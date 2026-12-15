/**
 * Pruebas unitarias de la generación manual de rutinas (política, caso de uso
 * y compensación entre PostgreSQL y MongoDB).
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:manual-routine:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type {
    INewRoutineData,
    IRoutineGateway,
} from "../src/application/gateways/routine-gateway.js";
import type { IRoutineStructureGateway } from "../src/application/gateways/routine-structure-gateway.js";
import type { ExerciseGateway } from "../src/application/gateways/exercise-gateway.js";
import { CreateManualRoutineInteractor } from "../src/application/use-cases/create-manual-routine/create-manual-routine-interactor.js";
import type {
    ICreateManualRoutineOutputBoundary,
    ICreateManualRoutineResponse,
} from "../src/application/use-cases/create-manual-routine/create-manual-routine-boundaries.js";
import type { ApplicationError } from "../src/application/errors/application-errors.js";
import type { Exercise } from "../src/domain/entities/exercise.js";
import type {
    IManualRoutineBlockInput,
    IManualRoutineInput,
    IProgramGenerationTarget,
} from "../src/domain/entities/routine-generation.js";
import type { IRoutineStructureData } from "../src/domain/entities/routine-structure.js";
import type { IRoutineSummary } from "../src/domain/entities/routine-summary.js";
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
const client: IUserActor = { idUser: 9, role: "CLIENT" };

function block(
    exerciseIds: readonly number[],
    type: IManualRoutineBlockInput["type"] = "Serie",
): IManualRoutineBlockInput {
    return {
        type,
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
        name: "Rutina manual",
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

describe("ManualRoutinePolicy", () => {
    const policy = new ManualRoutinePolicy();

    test("solo TRAINER y HEAD_TRAINER pueden generar", () => {
        assert.equal(policy.canGenerateRole("TRAINER"), true);
        assert.equal(policy.canGenerateRole("HEAD_TRAINER"), true);
        assert.equal(policy.canGenerateRole("ADMIN"), false);
        assert.equal(policy.canGenerateRole("CLIENT"), false);
    });

    test("calcula la cobertura por programa y exige el 70%", () => {
        const covering = policy.checkCoverage(PROGRAMS, EXERCISES.slice(0, 3));
        assert.equal(covering[0]?.covered, 6);
        assert.equal(covering[0]?.required, 5);
        assert.equal(covering[0]?.satisfied, true);

        const partial = policy.checkCoverage(PROGRAMS, [EXERCISES[2]!]);
        assert.equal(partial[0]?.covered, 2);
        assert.equal(partial[0]?.satisfied, false);
    });

    test("calcula parámetros a partir de los tipos de los ejercicios", () => {
        // Dos de fuerza y uno de cardio sobre tres ejercicios.
        const parameters = policy.computeParameters([
            EXERCISES[0]!,
            EXERCISES[1]!,
            EXERCISES[3]!,
        ]);
        assert.equal(parameters.exercisesNumber, 3);
        // Se reparte en centésimas como el generador automático: 67% / 33%.
        assert.equal(parameters.strength, 0.67);
        assert.equal(parameters.cardio, 0.33);
        assert.equal(parameters.flexibility, 0);
        assert.ok(
            Math.abs(
                parameters.strength +
                    parameters.cardio +
                    parameters.flexibility -
                    1,
            ) < 1e-9,
        );
    });

    test("exige que la estructura use exactamente los ejercicios seleccionados", () => {
        const missing = policy.validateInput(input());
        assert.deepEqual(missing, []);

        const structureWithExtra = input({
            structure: {
                version: 1,
                blocks: [
                    {
                        ...block([1, 2, 3]),
                        exercises: [
                            ...block([1, 2, 3]).exercises,
                            {
                                exerciseId: 5,
                                order: 4,
                                sets: 3,
                                repetitions: 10,
                                time: null,
                            },
                        ],
                    },
                ],
            },
        });
        assert.ok(policy.validateInput(structureWithExtra).length > 0);
    });
});

class TestPresenter implements ICreateManualRoutineOutputBoundary {
    status: number | undefined;
    body: unknown;
    failure: ApplicationError | undefined;

    presentSuccess(response: ICreateManualRoutineResponse): void {
        this.status = 201;
        this.body = response;
    }

    presentFailure(error: ApplicationError): void {
        this.failure = error;
        const statuses: Record<string, number> = {
            INSUFFICIENT_MUSCLE_COVERAGE: 422,
            PROGRAM_INACTIVE: 409,
        };
        this.status = statuses[error.code] ?? 400;
    }
}

function createFakes(options?: {
    failMongoSave?: boolean;
    programs?: readonly IProgramGenerationTarget[];
}) {
    const savedInPostgres: INewRoutineData[] = [];
    const deletedFromPostgres: number[] = [];
    const savedInMongo = new Map<number, IRoutineStructureData>();
    let nextId = 200;

    const routines = {
        findProgramsForGeneration: async () =>
            options?.programs ?? PROGRAMS,
        create: async (data: INewRoutineData): Promise<IRoutineSummary> => {
            savedInPostgres.push(data);
            const id = nextId++;
            return {
                id,
                name: data.name,
                date: new Date("2026-12-10"),
                idCreator: data.creatorId,
                creatorName: "Satoru Gojo",
                creatorSpecialty: "Fuerza e hipertrofia",
                parameters: data.parameters,
                programNames: ["Hipertrofia inicial"],
                assignedClientsCount: 0,
                automaticGeneration: false,
                isDeleted: false,
                validation: {
                    status: "Pendiente",
                    validatorId: null,
                    validatorName: null,
                    date: null,
                    observations: null,
                },
            };
        },
        deleteById: async (routineId: number) => {
            deletedFromPostgres.push(routineId);
        },
    } as unknown as IRoutineGateway;

    const structures: IRoutineStructureGateway = {
        findStructureByRoutineId: async (id) => savedInMongo.get(id) ?? null,
        saveStructure: async (id, structure) => {
            if (options?.failMongoSave) {
                throw new Error("Mongo connection failed");
            }
            savedInMongo.set(id, structure);
        },
        clearStructure: async (id) => {
            const current = savedInMongo.get(id);
            if (current !== undefined) {
                savedInMongo.set(id, { ...current, blocks: [] });
            }
        },
        deleteStructure: async (id) => {
            savedInMongo.delete(id);
        },
        listStructureRoutineIds: async () => [...savedInMongo.keys()],
        deleteStructures: async (ids) => {
            for (const id of ids) savedInMongo.delete(id);
            return ids.length;
        },
    };

    const exercises = {
        findByIds: async (ids: readonly number[]) =>
            EXERCISES.filter((exercise) => ids.includes(exercise.id)),
    } as unknown as ExerciseGateway;

    return {
        interactor: new CreateManualRoutineInteractor(
            routines,
            structures,
            exercises,
            new ManualRoutinePolicy(),
        ),
        savedInPostgres,
        deletedFromPostgres,
        savedInMongo,
    };
}

describe("CreateManualRoutineInteractor", () => {
    test("crea la rutina con parámetros calculados y estructura en MongoDB", async () => {
        const fakes = createFakes();
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            { actor: headTrainer, data: input() },
            presenter,
        );

        assert.equal(presenter.status, 201);
        assert.equal(fakes.savedInPostgres.length, 1);
        assert.equal(fakes.savedInPostgres[0]?.parameters.exercisesNumber, 3);
        assert.equal(fakes.savedInPostgres[0]?.parameters.strength, 1);
        assert.equal(fakes.savedInMongo.has(200), true);
    });

    test("rechaza CLIENT con ROUTINE_GENERATION_FORBIDDEN", async () => {
        const fakes = createFakes();
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            { actor: client, data: input() },
            presenter,
        );

        assert.equal(presenter.failure?.code, "ROUTINE_GENERATION_FORBIDDEN");
        assert.equal(fakes.savedInPostgres.length, 0);
    });

    test("rechaza un programa inactivo con PROGRAM_INACTIVE", async () => {
        const fakes = createFakes({
            programs: [{ ...PROGRAMS[0]!, active: false }],
        });
        const presenter = new TestPresenter();

        await fakes.interactor.execute(
            { actor: headTrainer, data: input() },
            presenter,
        );

        assert.equal(presenter.status, 409);
        assert.equal(presenter.failure?.code, "PROGRAM_INACTIVE");
        assert.equal(fakes.savedInPostgres.length, 0);
    });

    test("rechaza la falta de cobertura salvo con force=true", async () => {
        const presenter = new TestPresenter();
        const fakes = createFakes();

        await fakes.interactor.execute(
            {
                actor: headTrainer,
                data: input({ exerciseIds: [3] }),
            },
            presenter,
        );
        assert.equal(presenter.status, 422);
        assert.equal(presenter.failure?.code, "INSUFFICIENT_MUSCLE_COVERAGE");
        assert.equal(fakes.savedInPostgres.length, 0);

        const forced = new TestPresenter();
        await fakes.interactor.execute(
            {
                actor: headTrainer,
                data: input({ exerciseIds: [3], force: true }),
            },
            forced,
        );
        assert.equal(forced.status, 201);
        assert.equal(fakes.savedInPostgres.length, 1);
    });

    test("compensa PostgreSQL y MongoDB si falla la escritura documental", async () => {
        const fakes = createFakes({ failMongoSave: true });
        const presenter = new TestPresenter();

        await assert.rejects(
            () =>
                fakes.interactor.execute(
                    { actor: headTrainer, data: input() },
                    presenter,
                ),
            /Mongo connection failed/,
        );

        assert.deepEqual(fakes.deletedFromPostgres, [200]);
        assert.equal(fakes.savedInMongo.has(200), false);
        assert.equal(presenter.status, undefined);
    });
});
