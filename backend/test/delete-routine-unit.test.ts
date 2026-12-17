/**
 * Pruebas unitarias de la eliminación de rutinas: permisos por rol, borrado
 * físico de rutinas pendientes o rechazadas, baja lógica de rutinas aprobadas y bloqueo
 * de rutinas con asignaciones activas.
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:delete-routine:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/shared/application-errors.js";
import type {
    IRoutineGateway,
    IRoutineWithAccess,
} from "../src/application/gateways/routines/routine-gateway.js";
import type { IRoutineStructureGateway } from "../src/application/gateways/routines/routine-structure-gateway.js";
import type { DeleteRoutineOutputBoundary } from "../src/application/use-cases/routines/delete-routine/delete-routine-boundaries.js";
import { DeleteRoutineInteractor } from "../src/application/use-cases/routines/delete-routine/delete-routine-interactor.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import { RoutineAccessPolicy } from "../src/domain/policies/routines/routine-access-policy.js";

const ROUTINE_ID = 42;
const CREATOR_ID = 7;

const admin: IUserActor = { idUser: 1, role: "ADMIN" };
const creatorTrainer: IUserActor = { idUser: CREATOR_ID, role: "TRAINER" };
const otherTrainer: IUserActor = { idUser: 8, role: "TRAINER" };
const headTrainer: IUserActor = { idUser: 6, role: "HEAD_TRAINER" };
const client: IUserActor = { idUser: 9, role: "CLIENT" };

function target(options?: {
    readonly creatorId?: number;
    readonly validationInAllPrograms?: boolean;
    readonly validationStatus?: "Pendiente" | "Aprobada" | "Rechazada";
    readonly isDeleted?: boolean;
}): IRoutineWithAccess {
    const status = options?.validationStatus ?? "Pendiente";
    return {
        routine: {
            id: ROUTINE_ID,
            name: "Rutina de prueba",
            date: new Date("2026-12-10"),
            idCreator: options?.creatorId ?? CREATOR_ID,
            creatorName: "Entrenador creador",
            creatorSpecialty: "Fuerza",
            parameters: {
                strength: 1,
                cardio: 0,
                flexibility: 0,
                exercisesNumber: 3,
            },
            programNames: ["Hipertrofia inicial"],
            assignedClientsCount: 0,
            automaticGeneration: false,
            isDeleted: options?.isDeleted ?? false,
            validation: {
                status,
                validatorId: null,
                validatorName: null,
                date: null,
                observations: null,
            },
        },
        facts: {
            isAssigned: false,
            hasGenerationPermission: false,
            hasValidationPermission:
                options?.validationInAllPrograms ?? false,
            hasValidationPermissionInAllPrograms:
                options?.validationInAllPrograms ?? false,
        },
    };
}

class TestPresenter implements DeleteRoutineOutputBoundary {
    success = false;
    failure: ApplicationError | undefined;

    presentSuccess(): void {
        this.success = true;
    }

    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

function createInteractor(options?: {
    readonly target?: IRoutineWithAccess | null;
    readonly hasActiveAssignment?: boolean;
}) {
    const deleted: number[] = [];
    const deactivated: number[] = [];
    const clearedStructures: number[] = [];
    const deletedStructures: number[] = [];

    const routines = {
        findByIdWithAccess: async () =>
            options?.target === undefined ? target() : options.target,
        hasActiveAssignment: async () => options?.hasActiveAssignment ?? false,
        deactivateById: async (routineId: number) => {
            deactivated.push(routineId);
        },
        deleteById: async (routineId: number) => {
            deleted.push(routineId);
        },
    } as unknown as IRoutineGateway;

    const structures = {
        clearStructure: async (routineId: number) => {
            clearedStructures.push(routineId);
        },
        deleteStructure: async (routineId: number) => {
            deletedStructures.push(routineId);
        },
    } as unknown as IRoutineStructureGateway;

    return {
        interactor: new DeleteRoutineInteractor(
            routines,
            structures,
            new RoutineAccessPolicy(),
        ),
        deleted,
        deactivated,
        clearedStructures,
        deletedStructures,
    };
}

describe("DeleteRoutineInteractor", () => {
    test("el ADMIN elimina una rutina sin asignaciones activas", async () => {
        const { interactor, deleted, deletedStructures } = createInteractor();
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: admin, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure, undefined);
        assert.equal(presenter.success, true);
        assert.deepEqual(deleted, [ROUTINE_ID]);
        assert.deepEqual(deletedStructures, [ROUTINE_ID]);
    });

    test("el TRAINER que creó la rutina puede eliminarla", async () => {
        const { interactor, deleted } = createInteractor();
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: creatorTrainer, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure, undefined);
        assert.equal(presenter.success, true);
        assert.deepEqual(deleted, [ROUTINE_ID]);
    });

    test("otro TRAINER no puede eliminar la rutina", async () => {
        const { interactor, deleted, deletedStructures } = createInteractor();
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: otherTrainer, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure?.code, "ROUTINE_ACCESS_DENIED");
        assert.equal(presenter.success, false);
        assert.deepEqual(deleted, []);
        assert.deepEqual(deletedStructures, []);
    });

    test("un HEAD_TRAINER con validación en todos los programas puede eliminarla", async () => {
        const { interactor, deleted } = createInteractor({
            target: target({ validationInAllPrograms: true }),
        });
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: headTrainer, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure, undefined);
        assert.equal(presenter.success, true);
        assert.deepEqual(deleted, [ROUTINE_ID]);
    });

    test("un HEAD_TRAINER sin validación en todos los programas no puede eliminarla", async () => {
        const { interactor, deleted } = createInteractor({
            target: target({ validationInAllPrograms: false }),
        });
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: headTrainer, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure?.code, "ROUTINE_ACCESS_DENIED");
        assert.equal(presenter.success, false);
        assert.deepEqual(deleted, []);
    });

    test("un CLIENT no puede eliminar rutinas", async () => {
        const { interactor, deleted } = createInteractor();
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: client, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure?.code, "ROUTINE_ACCESS_DENIED");
        assert.equal(presenter.success, false);
        assert.deepEqual(deleted, []);
    });

    test("no elimina una rutina con una asignación activa", async () => {
        const { interactor, deleted, deactivated, deletedStructures } =
            createInteractor({
                hasActiveAssignment: true,
            });
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: admin, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure?.code, "ROUTINE_IN_USE");
        assert.equal(presenter.success, false);
        assert.deepEqual(deleted, []);
        assert.deepEqual(deactivated, []);
        assert.deepEqual(deletedStructures, []);
    });

    test("una rutina aprobada se desactiva y su estructura queda vacía", async () => {
        const {
            interactor,
            deleted,
            deactivated,
            clearedStructures,
            deletedStructures,
        } = createInteractor({
            target: target({ validationStatus: "Aprobada" }),
            hasActiveAssignment: true,
        });
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: admin, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure, undefined);
        assert.equal(presenter.success, true);
        assert.deepEqual(deleted, []);
        assert.deepEqual(deactivated, [ROUTINE_ID]);
        assert.deepEqual(clearedStructures, [ROUTINE_ID]);
        assert.deepEqual(deletedStructures, []);
    });

    test("una rutina rechazada se borra físicamente", async () => {
        const {
            interactor,
            deleted,
            deactivated,
            clearedStructures,
            deletedStructures,
        } = createInteractor({
            target: target({ validationStatus: "Rechazada" }),
        });
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: creatorTrainer, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure, undefined);
        assert.equal(presenter.success, true);
        assert.deepEqual(deleted, [ROUTINE_ID]);
        assert.deepEqual(deactivated, []);
        assert.deepEqual(clearedStructures, []);
        assert.deepEqual(deletedStructures, [ROUTINE_ID]);
    });

    test("no vuelve a eliminar una rutina ya eliminada lógicamente", async () => {
        const { interactor, deleted, deactivated, deletedStructures } =
            createInteractor({
                target: target({
                    validationStatus: "Aprobada",
                    isDeleted: true,
                }),
            });
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: admin, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure?.code, "ROUTINE_INACTIVE");
        assert.equal(presenter.success, false);
        assert.deepEqual(deleted, []);
        assert.deepEqual(deactivated, []);
        assert.deepEqual(deletedStructures, []);
    });

    test("devuelve ROUTINE_NOT_FOUND si la rutina no existe", async () => {
        const { interactor, deleted } = createInteractor({ target: null });
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: admin, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure?.code, "ROUTINE_NOT_FOUND");
        assert.equal(presenter.success, false);
        assert.deepEqual(deleted, []);
    });
});
