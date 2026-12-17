/**
 * Pruebas unitarias de la regeneración automática de rutinas: reglas de
 * acceso, validación, estado de validación y compensación entre PostgreSQL y
 * MongoDB.
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:regenerate:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/shared/application-errors.js";
import type { ExerciseGateway } from "../src/application/gateways/exercises/exercise-gateway.js";
import type { MuscleGroupGateway } from "../src/application/gateways/exercises/muscle-group-gateway.js";
import type {
    IRoutineEditState,
    IRoutineGateway,
    IUpdateRoutineData,
} from "../src/application/gateways/routines/routine-gateway.js";
import type { IRoutineStructureGateway } from "../src/application/gateways/routines/routine-structure-gateway.js";
import { MuscleGroupChecker } from "../src/application/services/exercises/muscle-group-checker.js";
import type {
    IRegenerateRoutineOutputBoundary,
    IRegenerateRoutineResponse,
} from "../src/application/use-cases/routines/regenerate-routine/regenerate-routine-boundaries.js";
import { RegenerateRoutineInteractor } from "../src/application/use-cases/routines/regenerate-routine/regenerate-routine-interactor.js";
import type { Exercise } from "../src/domain/entities/exercises/exercise.js";
import type {
    IGenerateRoutineInput,
    IProgramGenerationTarget,
} from "../src/domain/entities/routines/routine-generation.js";
import type { IRoutineStructureData } from "../src/domain/entities/routines/routine-structure.js";
import type {
    IRoutineSummary,
    RoutineValidationStatus,
} from "../src/domain/entities/routines/routine-summary.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import { RoutineGenerationPolicy } from "../src/domain/policies/routines/routine-generation-policy.js";
import { RoutineGenerator } from "../src/domain/services/routines/routine-generator.js";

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

function input(
    overrides: Partial<IGenerateRoutineInput> = {},
): IGenerateRoutineInput {
    return {
        name: "Rutina regenerada",
        programIds: [1],
        muscleGroupIds: [],
        exerciseCount: 3,
        typeProportions: { FUERZA: 100, CARDIO: 0, FLEXIBILIDAD: 0 },
        intensity: "MEDIA",
        preferredExerciseIds: [],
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

class TestPresenter implements IRegenerateRoutineOutputBoundary {
    status: number | undefined;
    body: IRegenerateRoutineResponse | undefined;
    failure: ApplicationError | undefined;

    presentSuccess(response: IRegenerateRoutineResponse): void {
        this.status = 200;
        this.body = response;
    }

    presentFailure(error: ApplicationError): void {
        this.failure = error;
        const statuses: Record<string, number> = {
            INVALID_DATA: 400,
            INSUFFICIENT_EXERCISES: 422,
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
        findAll: async () => EXERCISES,
        findByIds: async (ids: readonly number[]) =>
            EXERCISES.filter((exercise) => ids.includes(exercise.id)),
    } as unknown as ExerciseGateway;

    const muscleGroups = {
        findByIds: async (ids: readonly number[]) =>
            ids.map((id) => ({ id, name: `Grupo ${id}` })),
    } as unknown as MuscleGroupGateway;

    return {
        interactor: new RegenerateRoutineInteractor(
            routines,
            structures,
            exercises,
            new MuscleGroupChecker(muscleGroups),
            new RoutineGenerationPolicy(),
            new RoutineGenerator(),
        ),
        updates,
        markedPending,
        mongo,
    };
}

describe("RegenerateRoutineInteractor", () => {
    test("regenera nombre, parámetros y estructura de una rutina pendiente", async () => {
        const fakes = createFakes();
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            { actor: headTrainer, routineId: 10, data: input() },
            presenter,
        );

        assert.equal(presenter.status, 200, presenter.failure?.message);
        assert.equal(fakes.updates.length, 1);
        assert.equal(fakes.updates[0]?.name, "Rutina regenerada");
        assert.equal(fakes.updates[0]?.parameters.exercisesNumber, 3);
        assert.deepEqual(fakes.updates[0]?.programIds, [1]);
        assert.equal(fakes.updates[0]?.exerciseIds.length, 3);
        assert.ok((fakes.mongo.get(10)?.blocks.length ?? 0) >= 1);
        // Una rutina pendiente no agrega otro evento al historial.
        assert.deepEqual(fakes.markedPending, []);
    });

    test("permite cambiar solo el nombre conservando los parámetros generados", async () => {
        const fakes = createFakes();
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            {
                actor: headTrainer,
                routineId: 10,
                data: input({ name: "Otro nombre" }),
            },
            presenter,
        );

        assert.equal(presenter.status, 200, presenter.failure?.message);
        assert.equal(fakes.updates[0]?.name, "Otro nombre");
        assert.equal(presenter.body?.routine.name, "Otro nombre");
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

    test("solo el creador puede regenerar la rutina", async () => {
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

    test("no regenera una rutina aprobada, pero sí una rechazada", async () => {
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

        assert.equal(
            rejectedPresenter.status,
            200,
            rejectedPresenter.failure?.message,
        );
        assert.equal(rejected.updates.length, 1);
        assert.equal(
            rejectedPresenter.body?.routine.validation.status,
            "Pendiente",
        );
        assert.deepEqual(rejected.markedPending, [
            { idRoutine: 10, idActor: 6 },
        ]);
    });

    test("rechaza datos inválidos antes de tocar la rutina", async () => {
        const fakes = createFakes();
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            {
                actor: headTrainer,
                routineId: 10,
                data: input({ exerciseCount: 0 }),
            },
            presenter,
        );

        assert.equal(presenter.status, 400);
        assert.equal(presenter.failure?.code, "INVALID_ROUTINE_DATA");
        assert.equal(fakes.updates.length, 0);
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
