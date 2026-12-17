/**
 * Pruebas unitarias del historial de validación: reenvío de filtros, paginación
 * y alcance por rol.
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:validation-history:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/shared/application-errors.js";
import type {
    IRoutineEditState,
    IRoutineGateway,
    IRoutineValidationHistoryFilters,
    IRoutineValidationHistoryPage,
} from "../src/application/gateways/routines/routine-gateway.js";
import type {
    IGetRoutineValidationHistoryOutputBoundary,
    IGetRoutineValidationHistoryResponse,
} from "../src/application/use-cases/validation/get-routine-validation-history/get-routine-validation-history-boundaries.js";
import { GetRoutineValidationHistoryInteractor } from "../src/application/use-cases/validation/get-routine-validation-history/get-routine-validation-history-interactor.js";
import type { IRoutineValidationHistoryEntry } from "../src/domain/entities/validation/routine-validation-history.js";
import type {
    IRoutineSummary,
    RoutineValidationStatus,
} from "../src/domain/entities/routines/routine-summary.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";

const creator: IUserActor = { idUser: 7, role: "TRAINER" };
const otherTrainer: IUserActor = { idUser: 8, role: "TRAINER" };
const admin: IUserActor = { idUser: 1, role: "ADMIN" };
const headTrainer: IUserActor = { idUser: 6, role: "HEAD_TRAINER" };
const client: IUserActor = { idUser: 9, role: "CLIENT" };

function summary(
    idCreator: number,
    status: RoutineValidationStatus,
    validatorId: number | null,
): IRoutineSummary {
    return {
        id: 10,
        name: "Rutina",
        date: new Date("2026-12-10"),
        idCreator,
        creatorName: "Creador",
        creatorSpecialty: "Fuerza",
        parameters: { strength: 1, cardio: 0, flexibility: 0, exercisesNumber: 1 },
        programNames: ["Programa"],
        assignedClientsCount: 0,
        automaticGeneration: true,
        isDeleted: false,
        validation: {
            status,
            validatorId,
            validatorName: validatorId === null ? null : "Validador",
            date: validatorId === null ? null : new Date("2026-12-11"),
            observations: null,
        },
    };
}

function entry(id: number): IRoutineValidationHistoryEntry {
    return {
        id,
        routineId: 10,
        state: id === 3 ? "Pendiente" : "Aprobada",
        date: new Date("2026-12-10"),
        actorId: 6,
        actorName: "Satoru Gojo",
        observations: "",
    };
}

function filters(
    overrides: Partial<IRoutineValidationHistoryFilters> = {},
): IRoutineValidationHistoryFilters {
    return {
        search: "gojo",
        actorId: 6,
        sortBy: "date",
        sortOrder: "asc",
        page: 2,
        limit: 5,
        ...overrides,
    };
}

class TestPresenter implements IGetRoutineValidationHistoryOutputBoundary {
    status: number | undefined;
    body: IGetRoutineValidationHistoryResponse | undefined;
    failure: ApplicationError | undefined;

    presentSuccess(response: IGetRoutineValidationHistoryResponse): void {
        this.status = 200;
        this.body = response;
    }

    presentFailure(error: ApplicationError): void {
        this.failure = error;
        this.status = error.code === "ROUTINE_NOT_FOUND" ? 404 : 403;
    }
}

function createFakes(options?: {
    routineExists?: boolean;
    idCreator?: number;
    status?: RoutineValidationStatus;
    validatorId?: number | null;
    didValidate?: boolean;
}) {
    const lastFilters: IRoutineValidationHistoryFilters[] = [];
    const current: IRoutineEditState = {
        routine: summary(
            options?.idCreator ?? 7,
            options?.status ?? "Rechazada",
            options?.validatorId ?? null,
        ),
        programIds: [1],
        exerciseIds: [1],
    };

    const routines = {
        findByIdForEdit: async (): Promise<IRoutineEditState | null> =>
            options?.routineExists === false ? null : current,
        hasValidationAction: async (): Promise<boolean> =>
            options?.didValidate ?? false,
        findValidationHistory: async (
            _routineId: number,
            query: IRoutineValidationHistoryFilters,
        ): Promise<IRoutineValidationHistoryPage> => {
            lastFilters.push(query);
            return { entries: [entry(3), entry(2)], total: 7 };
        },
    } as unknown as IRoutineGateway;

    return {
        interactor: new GetRoutineValidationHistoryInteractor(routines),
        lastFilters,
    };
}

describe("GetRoutineValidationHistoryInteractor", () => {
    test("reenvía los filtros y devuelve la paginación", async () => {
        const fakes = createFakes({ idCreator: 7 });
        const presenter = new TestPresenter();
        const query = filters();

        await fakes.interactor.execute(
            { actor: creator, routineId: 10, filters: query },
            presenter,
        );

        assert.equal(presenter.status, 200, presenter.failure?.message);
        assert.deepEqual(fakes.lastFilters, [query]);
        assert.equal(presenter.body?.routineId, 10);
        assert.equal(presenter.body?.history.length, 2);
        assert.equal(presenter.body?.total, 7);
        assert.equal(presenter.body?.page, 2);
        assert.equal(presenter.body?.limit, 5);
    });

    test("el creador y el admin ven el historial; un entrenador ajeno no", async () => {
        for (const actor of [creator, admin]) {
            const fakes = createFakes({ idCreator: 7 });
            const presenter = new TestPresenter();
            await fakes.interactor.execute(
                { actor, routineId: 10, filters: filters() },
                presenter,
            );
            assert.equal(presenter.status, 200, actor.role);
        }

        const foreign = createFakes({ idCreator: 7 });
        const foreignPresenter = new TestPresenter();
        await foreign.interactor.execute(
            { actor: otherTrainer, routineId: 10, filters: filters() },
            foreignPresenter,
        );
        assert.equal(foreignPresenter.failure?.code, "ROUTINE_ACCESS_DENIED");
        assert.equal(foreign.lastFilters.length, 0);
    });

    test("un jefe de sala accede si participó como validador", async () => {
        // Ni creador ni validador actual: el permiso viene del historial.
        const fakes = createFakes({
            idCreator: 7,
            status: "Pendiente",
            validatorId: null,
            didValidate: true,
        });
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            { actor: headTrainer, routineId: 10, filters: filters() },
            presenter,
        );

        assert.equal(presenter.status, 200, presenter.failure?.message);
    });

    test("un jefe de sala sin vínculo y el cliente no acceden", async () => {
        for (const actor of [headTrainer, client]) {
            const fakes = createFakes({
                idCreator: 7,
                status: "Pendiente",
                validatorId: null,
                didValidate: false,
            });
            const presenter = new TestPresenter();
            await fakes.interactor.execute(
                { actor, routineId: 10, filters: filters() },
                presenter,
            );
            assert.equal(presenter.failure?.code, "ROUTINE_ACCESS_DENIED");
            assert.equal(fakes.lastFilters.length, 0);
        }
    });

    test("devuelve 404 si la rutina no existe", async () => {
        const fakes = createFakes({ routineExists: false });
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            { actor: admin, routineId: 10, filters: filters() },
            presenter,
        );

        assert.equal(presenter.status, 404);
        assert.equal(presenter.failure?.code, "ROUTINE_NOT_FOUND");
        assert.equal(fakes.lastFilters.length, 0);
    });
});
