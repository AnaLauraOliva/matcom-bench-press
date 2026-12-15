/**
 * Pruebas unitarias de la modificación manual de rutinas: reglas de acceso,
 * recálculo de parámetros, cobertura y compensación entre PostgreSQL y MongoDB.
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:manual-routine-edit:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/application-errors.js";
import type { ExerciseGateway } from "../src/application/gateways/exercise-gateway.js";
import type {
    IRoutineEditState,
    IRoutineGateway,
    IUpdateRoutineData,
} from "../src/application/gateways/routine-gateway.js";
import type { IRoutineStructureGateway } from "../src/application/gateways/routine-structure-gateway.js";
import type {
    IUpdateManualRoutineOutputBoundary,
    IUpdateManualRoutineResponse,
} from "../src/application/use-cases/update-manual-routine/update-manual-routine-boundaries.js";
import { UpdateManualRoutineInteractor } from "../src/application/use-cases/update-manual-routine/update-manual-routine-interactor.js";
import type { Exercise } from "../src/domain/entities/exercise.js";
import type {
    IManualRoutineBlockInput,
    IManualRoutineInput,
    IProgramGenerationTarget,
} from "../src/domain/entities/routine-generation.js";
import type { IRoutineStructureData } from "../src/domain/entities/routine-structure.js";
import type {
    IRoutineSummary,
    RoutineValidationStatus,
} from "../src/domain/entities/routine-summary.js";
import type { IUserActor } from "../src/domain/entities/user-actor.js";
import { ManualRoutinePolicy } from "../src/domain/policies/manual-routine-policy.js";

const EXERCISES: readonly Exercise[] = [
    {
        id: 1,
        name: "Press de banca",
        description: "Empuje horizontal",
        intensity: "ALTA",
        types: ["FUERZA"],
        muscleGroupIds: [1, 3, 5],
        creatorId: 6,
        date: new Date("2026-11-01"),
    },
    {
        id: 2,
        name: "Sentadilla",
        description: "Flexión de rodillas",
        intensity: "ALTA",
        types: ["FUERZA"],
        muscleGroupIds: [6, 8],
        creatorId: 6,
        date: new Date("2026-11-01"),
    },
    {
        id: 3,
        name: "Remo con mancuerna",
        description: "Tracción unilateral",
        intensity: "MEDIA",
        types: ["FUERZA"],
        muscleGroupIds: [2, 4],
        creatorId: 6,
        date: new Date("2026-11-01"),
    },
    {
        id: 5,
        name: "Caminata rápida",
        description: "Cardio continuo",
        intensity: "BAJA",
        types: ["CARDIO"],
        muscleGroupIds: [6, 8, 10],
        creatorId: 7,
        date: new Date("2026-11-01"),
    },
];

const PROGRAMS: readonly IProgramGenerationTarget[] = [
    {
        id: 1,
        name: "Hipertrofia inicial",
        active: true,
        hasGenerationPermission: true,
        muscleGroupIds: [1, 2, 4, 5, 6, 8],
    },
];

const headTrainer: IUserActor = { idUser: 6, role: "HEAD_TRAINER" };
const otherTrainer: IUserActor = { idUser: 7, role: "TRAINER" };
const client: IUserActor = { idUser: 9, role: "CLIENT" };

function block(exerciseIds: readonly number[]): IManualRoutineBlockInput {
    return {
        type: "Serie",
        order: 1,
        duration: null,
        repetitions: 10,
        rest: 60,
        exercises: exerciseIds.map((exerciseId, index) => ({
            exerciseId,
            order: index + 1,
            sets: 3,
            repetitions: 10,
            time: null,
        })),
        blocks: [],
    };
}

function input(overrides: Partial<IManualRoutineInput> = {}): IManualRoutineInput {
    const exerciseIds = overrides.exerciseIds ?? [1, 2, 3];
    return {
        name: "Rutina actualizada",
        programIds: [1],
        exerciseIds,
        structure: {
            version: 1,
            blocks: [block(exerciseIds)],
        },
        force: false,
        ...overrides,
    };
}

function summary(
    id: number,
    name: string,
    parameters: IRoutineSummary["parameters"],
    status: RoutineValidationStatus = "Pendiente",
    idCreator = 6,
): IRoutineSummary {
    return {
        id,
        name,
        date: new Date("2026-12-10"),
        idCreator,
        creatorName: "Satoru Gojo",
        creatorSpecialty: "Fuerza e hipertrofia",
        parameters,
        programNames: ["Hipertrofia inicial"],
        assignedClientsCount: 0,
        automaticGeneration: true,
        isDeleted: false,
        validation: {
            status,
            validatorId: status === "Pendiente" ? null : 6,
            validatorName: status === "Pendiente" ? null : "Satoru Gojo",
            date: status === "Pendiente" ? null : new Date("2026-12-11"),
            observations: null,
        },
    };
}

function oldStructure(): IRoutineStructureData {
    return {
        version: 1,
        blocks: [
            {
                type: "Serie",
                order: 1,
                duration: null,
                repetitions: 12,
                rest: 90,
                exercises: [
                    {
                        exerciseId: 1,
                        exerciseName: null,
                        order: 1,
                        sets: 4,
                        repetitions: 12,
                        time: null,
                        intensity: "Medio",
                    },
                ],
                blocks: [],
            },
        ],
    };
}

class TestPresenter implements IUpdateManualRoutineOutputBoundary {
    status: number | undefined;
    body: IUpdateManualRoutineResponse | undefined;
    failure: ApplicationError | undefined;

    presentSuccess(response: IUpdateManualRoutineResponse): void {
        this.status = 200;
        this.body = response;
    }

    presentFailure(error: ApplicationError): void {
        this.failure = error;
        const statuses: Record<string, number> = {
            INSUFFICIENT_MUSCLE_COVERAGE: 422,
            ROUTINE_ACCESS_DENIED: 403,
            ROUTINE_GENERATION_FORBIDDEN: 403,
            ROUTINE_NOT_FOUND: 404,
            ROUTINE_ALREADY_ACCEPTED: 409,
        };
        this.status = statuses[error.code] ?? 400;
    }
}

function createFakes(options?: {
    failMongoSave?: boolean;
    hasCurrentPermission?: boolean;
    routineExists?: boolean;
    validationStatus?: RoutineValidationStatus;
    idCreator?: number;
    updates?: IUpdateRoutineData[];
}) {
    const previousSummary = summary(
        10,
        "Nombre anterior",
        { strength: 1, cardio: 0, flexibility: 0, exercisesNumber: 1 },
        options?.validationStatus,
        options?.idCreator ?? 6,
    );
    const current: IRoutineEditState = {
        routine: previousSummary,
        programIds: [1],
        exerciseIds: [1],
    };
    const updates = options?.updates ?? [];
    const markedPending: { idRoutine: number; idActor: number }[] = [];
    const mongo = new Map<number, IRoutineStructureData>();
    mongo.set(10, oldStructure());
    let saveAttempts = 0;

    const routines = {
        findByIdForEdit: async (id: number): Promise<IRoutineEditState | null> =>
            options?.routineExists === false || id !== 10 ? null : current,
        findProgramsForGeneration: async (
            _actorId: number,
            ids: readonly number[],
        ) =>
            PROGRAMS.filter((program) => ids.includes(program.id)).map(
                (program) => ({
                    ...program,
                    hasGenerationPermission:
                        options?.hasCurrentPermission ?? true,
                }),
            ),
        update: async (
            _id: number,
            data: IUpdateRoutineData,
        ): Promise<IRoutineSummary> => {
            updates.push(data);
            return summary(10, data.name, data.parameters);
        },
        markModifiedRoutineAsPending: async (
            idRoutine: number,
            idActor: number,
        ): Promise<void> => {
            markedPending.push({ idRoutine, idActor });
        },
    } as unknown as IRoutineGateway;

    const structures: IRoutineStructureGateway = {
        findStructureByRoutineId: async (id) => mongo.get(id) ?? null,
        saveStructure: async (id, structure) => {
            saveAttempts += 1;
            if (options?.failMongoSave && saveAttempts === 1) {
                throw new Error("Mongo connection failed");
            }
            mongo.set(id, structure);
        },
        clearStructure: async (id) => {
            const current = mongo.get(id);
            if (current !== undefined) {
                mongo.set(id, { ...current, blocks: [] });
            }
        },
        deleteStructure: async (id) => {
            mongo.delete(id);
        },
        listStructureRoutineIds: async () => [...mongo.keys()],
        deleteStructures: async (ids) => {
            for (const id of ids) mongo.delete(id);
            return ids.length;
        },
    };

    const exercises = {
        findByIds: async (ids: readonly number[]) =>
            EXERCISES.filter((exercise) => ids.includes(exercise.id)),
    } as unknown as ExerciseGateway;

    return {
        interactor: new UpdateManualRoutineInteractor(
            routines,
            structures,
            exercises,
            new ManualRoutinePolicy(),
        ),
        updates,
        markedPending,
        mongo,
    };
}

describe("UpdateManualRoutineInteractor", () => {
    test("actualiza la rutina, recalcula parámetros y reemplaza la estructura", async () => {
        const fakes = createFakes();
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            { actor: headTrainer, routineId: 10, data: input() },
            presenter,
        );

        assert.equal(presenter.status, 200, presenter.failure?.message);
        assert.equal(fakes.updates.length, 1);
        assert.equal(fakes.updates[0]?.name, "Rutina actualizada");
        assert.equal(fakes.updates[0]?.parameters.exercisesNumber, 3);
        assert.equal(fakes.updates[0]?.parameters.strength, 1);
        assert.deepEqual(fakes.updates[0]?.programIds, [1]);
        assert.deepEqual(fakes.updates[0]?.exerciseIds, [1, 2, 3]);
        assert.equal(fakes.mongo.get(10)?.blocks[0]?.exercises.length, 3);
    });

    test("rechaza CLIENT y rutinas inexistentes", async () => {
        const byClient = createFakes();
        const clientPresenter = new TestPresenter();
        await byClient.interactor.execute(
            { actor: client, routineId: 10, data: input() },
            clientPresenter,
        );
        assert.equal(
            clientPresenter.failure?.code,
            "ROUTINE_GENERATION_FORBIDDEN",
        );

        const missing = createFakes({ routineExists: false });
        const missingPresenter = new TestPresenter();
        await missing.interactor.execute(
            { actor: headTrainer, routineId: 10, data: input() },
            missingPresenter,
        );
        assert.equal(missingPresenter.failure?.code, "ROUTINE_NOT_FOUND");
        assert.equal(missing.updates.length, 0);
    });

    test("solo el creador puede modificar la rutina", async () => {
        // El actor tiene permiso en el programa, pero no creó la rutina.
        const fakes = createFakes({ idCreator: 6 });
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            { actor: otherTrainer, routineId: 10, data: input() },
            presenter,
        );

        assert.equal(presenter.status, 403);
        assert.equal(presenter.failure?.code, "ROUTINE_ACCESS_DENIED");
        assert.equal(fakes.updates.length, 0);
    });

    test("exige permiso de generación en los programas actuales", async () => {
        const fakes = createFakes({ hasCurrentPermission: false });
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            { actor: headTrainer, routineId: 10, data: input() },
            presenter,
        );

        assert.equal(presenter.status, 403);
        assert.equal(presenter.failure?.code, "ROUTINE_ACCESS_DENIED");
        assert.equal(fakes.updates.length, 0);
    });

    test("no modifica una rutina ya aprobada, pero sí una rechazada", async () => {
        const accepted = createFakes({ validationStatus: "Aprobada" });
        const acceptedPresenter = new TestPresenter();

        await accepted.interactor.execute(
            { actor: headTrainer, routineId: 10, data: input() },
            acceptedPresenter,
        );

        assert.equal(acceptedPresenter.status, 409);
        assert.equal(
            acceptedPresenter.failure?.code,
            "ROUTINE_ALREADY_ACCEPTED",
        );
        assert.equal(accepted.updates.length, 0);

        const rejected = createFakes({ validationStatus: "Rechazada" });
        const rejectedPresenter = new TestPresenter();

        await rejected.interactor.execute(
            { actor: headTrainer, routineId: 10, data: input() },
            rejectedPresenter,
        );

        assert.equal(rejectedPresenter.status, 200, rejectedPresenter.failure?.message);
        assert.equal(rejected.updates.length, 1);
        assert.deepEqual(rejected.markedPending, [
            { idRoutine: 10, idActor: 6 },
        ]);
        assert.equal(accepted.markedPending.length, 0);
    });

    test("rechaza la falta de cobertura salvo con force=true", async () => {
        const fakes = createFakes();
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            {
                actor: headTrainer,
                routineId: 10,
                data: input({ exerciseIds: [3] }),
            },
            presenter,
        );
        assert.equal(presenter.status, 422);
        assert.equal(presenter.failure?.code, "INSUFFICIENT_MUSCLE_COVERAGE");
        assert.equal(fakes.updates.length, 0);

        const forced = new TestPresenter();
        await fakes.interactor.execute(
            {
                actor: headTrainer,
                routineId: 10,
                data: input({ exerciseIds: [3], force: true }),
            },
            forced,
        );
        assert.equal(forced.status, 200);
        assert.equal(fakes.updates.length, 1);
    });

    test("restaura PostgreSQL y MongoDB si falla la escritura documental", async () => {
        const fakes = createFakes({ failMongoSave: true });
        const presenter = new TestPresenter();

        await assert.rejects(
            () =>
                fakes.interactor.execute(
                    { actor: headTrainer, routineId: 10, data: input() },
                    presenter,
                ),
            /Mongo connection failed/,
        );

        assert.equal(fakes.updates.length, 2);
        assert.equal(fakes.updates[1]?.name, "Nombre anterior");
        assert.equal(fakes.updates[1]?.parameters.exercisesNumber, 1);
        assert.deepEqual(fakes.updates[1]?.exerciseIds, [1]);
        assert.deepEqual(
            fakes.mongo.get(10)?.blocks[0]?.exercises.map((e) => e.exerciseId),
            [1],
        );
        assert.equal(presenter.status, undefined);
    });
});
