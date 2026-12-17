/**
 * Pruebas unitarias del generador automático de rutinas (dominio, caso de uso,
 * controlador, presenter y caché de estructuras).
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:generator
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { Exercise } from "../src/domain/entities/exercises/exercise.js";
import type { IProgramGenerationTarget } from "../src/domain/entities/routines/routine-generation.js";
import type { IRoutineStructureData } from "../src/domain/entities/routines/routine-structure.js";
import type { IRoutineSummary } from "../src/domain/entities/routines/routine-summary.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import { RoutineGenerationPolicy } from "../src/domain/policies/routines/routine-generation-policy.js";
import { RoutineGenerator } from "../src/domain/services/routines/routine-generator.js";
import type { ExerciseGateway } from "../src/application/gateways/exercises/exercise-gateway.js";
import type { MuscleGroupGateway } from "../src/application/gateways/exercises/muscle-group-gateway.js";
import type {
    IListPendingRoutinesPage,
    INewRoutineData,
    IRoutineEditState,
    IRoutineGateway,
    IRoutinePagination,
    IUpdateRoutineData,
} from "../src/application/gateways/routines/routine-gateway.js";
import type { IRoutineStructureGateway } from "../src/application/gateways/routines/routine-structure-gateway.js";
import { MuscleGroupChecker } from "../src/application/services/exercises/muscle-group-checker.js";
import { GenerateRoutineInteractor } from "../src/application/use-cases/routines/generate-routine/generate-routine-interactor.js";
import { CachedRoutineStructureGateway } from "../src/interfaces/gateways/routines/cached-routine-structure-gateway.js";
import { GenerateRoutinePresenter } from "../src/interfaces/presenters/routines/generate-routine-presenter.js";
import { generateRoutineBodySchema } from "../src/interfaces/validators/routines/routine-schemas.js";
import { IRegisterRoutineValidationResult } from "../src/domain/entities/validation/routine-validation-result.js";

const SAMPLE_EXERCISES: readonly Exercise[] = [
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
        id: 4,
        name: "Curl de bíceps",
        description: "Flexión de codo",
        intensity: "BAJA",
        types: ["FUERZA"],
        muscleGroupIds: [4],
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
    {
        id: 6,
        name: "Bicicleta estática",
        description: "Pedaleo continuo",
        intensity: "MEDIA",
        types: ["CARDIO"],
        muscleGroupIds: [6, 7, 10],
        creatorId: 7,
        date: new Date("2026-11-01"),
    },
    {
        id: 7,
        name: "Plancha abdominal",
        description: "Isométrico de core",
        intensity: "MEDIA",
        types: ["FUERZA"],
        muscleGroupIds: [9],
        creatorId: 7,
        date: new Date("2026-11-01"),
    },
    {
        id: 8,
        name: "Estiramiento de isquiotibiales",
        description: "Elongación posterior",
        intensity: "BAJA",
        types: ["FLEXIBILIDAD"],
        muscleGroupIds: [7],
        creatorId: 8,
        date: new Date("2026-11-01"),
    },
    {
        id: 9,
        name: "Estiramiento de pectoral",
        description: "Apertura de pecho",
        intensity: "BAJA",
        types: ["FLEXIBILIDAD"],
        muscleGroupIds: [1],
        creatorId: 8,
        date: new Date("2026-11-01"),
    },
    {
        id: 10,
        name: "Movilidad de cadera",
        description: "Rotaciones controladas",
        intensity: "BAJA",
        types: ["FLEXIBILIDAD"],
        muscleGroupIds: [8, 6],
        creatorId: 8,
        date: new Date("2026-11-01"),
    },
];

const SAMPLE_PROGRAMS: readonly IProgramGenerationTarget[] = [
    {
        id: 1,
        name: "Hipertrofia inicial",
        active: true,
        hasGenerationPermission: true,
        muscleGroupIds: [1, 2, 4, 5, 6, 8],
    },
];

const trainerActor: IUserActor = { idUser: 6, role: "TRAINER" };
const headTrainerActor: IUserActor = { idUser: 6, role: "HEAD_TRAINER" };
const adminActor: IUserActor = { idUser: 1, role: "ADMIN" };
const clientActor: IUserActor = { idUser: 9, role: "CLIENT" };

describe("RoutineGenerationPolicy", () => {
    const policy = new RoutineGenerationPolicy();

    test("solo TRAINER y HEAD_TRAINER pueden generar rutinas", () => {
        assert.equal(policy.canGenerateRole("TRAINER"), true);
        assert.equal(policy.canGenerateRole("HEAD_TRAINER"), true);
        assert.equal(policy.canGenerateRole("ADMIN"), false);
        assert.equal(policy.canGenerateRole("CLIENT"), false);
    });

    test("acepta proporciones en 100 o en 1 y rechaza sumas inválidas", () => {
        const validHundred = policy.validateInput({
            name: "",
            programIds: [1],
            muscleGroupIds: [],
            exerciseCount: 5,
            typeProportions: { FUERZA: 50, CARDIO: 30, FLEXIBILIDAD: 20 },
            intensity: "MEDIA",
            preferredExerciseIds: [],
        });
        assert.deepEqual(validHundred, []);

        const validUnit = policy.validateInput({
            name: "",
            programIds: [1],
            muscleGroupIds: [],
            exerciseCount: 5,
            typeProportions: { FUERZA: 0.5, CARDIO: 0.3, FLEXIBILIDAD: 0.2 },
            intensity: "MEDIA",
            preferredExerciseIds: [],
        });
        assert.deepEqual(validUnit, []);

        const invalidSum = policy.validateInput({
            name: "",
            programIds: [1],
            muscleGroupIds: [],
            exerciseCount: 5,
            typeProportions: { FUERZA: 60, CARDIO: 30, FLEXIBILIDAD: 20 },
            intensity: "MEDIA",
            preferredExerciseIds: [],
        });
        assert.equal(invalidSum.length > 0, true);

        const tooManyPreferred = policy.validateInput({
            name: "",
            programIds: [1],
            muscleGroupIds: [],
            exerciseCount: 2,
            typeProportions: { FUERZA: 50, CARDIO: 30, FLEXIBILIDAD: 20 },
            intensity: "MEDIA",
            preferredExerciseIds: [1, 2, 3],
        });
        assert.equal(tooManyPreferred.length > 0, true);
    });
});

describe("RoutineGenerator", () => {
    const generator = new RoutineGenerator();

    test("genera una rutina automáticamente sin seleccionar ejercicios", () => {
        const result = generator.generate({
            input: {
                name: "",
                programIds: [1],
                muscleGroupIds: [1, 2, 6],
                exerciseCount: 6,
                typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                intensity: "ALTA",
                preferredExerciseIds: [],
            },
            programs: SAMPLE_PROGRAMS,
            bankExercises: SAMPLE_EXERCISES,
        });

        assert.equal(result.ok, true);
        if (!result.ok) return;

        assert.equal(result.plan.name, "Rutina · Hipertrofia inicial");
        assert.equal(result.plan.exerciseIds.length, 6);
        assert.equal(new Set(result.plan.exerciseIds).size, 6);
        assert.equal(result.plan.parameters.exercisesNumber, 6);
        const propSum =
            result.plan.parameters.strength +
            result.plan.parameters.cardio +
            result.plan.parameters.flexibility;
        assert.ok(Math.abs(propSum - 1) < 1e-6);

        assert.equal(result.plan.structure.version, 1);
        assert.ok(result.plan.structure.blocks.length >= 2);
        assert.equal(result.plan.structure.blocks[0]?.type, "Calentamiento");

        const pressInBlocks = result.plan.structure.blocks
            .flatMap((block) => block.exercises)
            .find((entry) => entry.exerciseId === 1);
        if (pressInBlocks) {
            assert.equal(pressInBlocks.intensity, "Alto");
        }
    });

    test("incluye ejercicios marcados y completa el resto desde el banco", () => {
        const result = generator.generate({
            input: {
                name: "Rutina mixta",
                programIds: [1],
                muscleGroupIds: [],
                exerciseCount: 5,
                typeProportions: { FUERZA: 60, CARDIO: 20, FLEXIBILIDAD: 20 },
                intensity: "MEDIA",
                preferredExerciseIds: [4, 5],
            },
            programs: SAMPLE_PROGRAMS,
            bankExercises: SAMPLE_EXERCISES,
        });

        assert.equal(result.ok, true);
        if (!result.ok) return;

        assert.equal(result.plan.name, "Rutina mixta");
        assert.equal(result.plan.exerciseIds.length, 5);
        assert.ok(result.plan.exerciseIds.includes(4));
        assert.ok(result.plan.exerciseIds.includes(5));
    });

    test("completa con otros tipos si no hay suficientes de un tipo solicitado", () => {
        // 50% CARDIO sobre 8 = 4 CARDIO, pero el banco solo tiene 2 CARDIO.
        const result = generator.generate({
            input: {
                name: "",
                programIds: [1],
                muscleGroupIds: [],
                exerciseCount: 8,
                typeProportions: { FUERZA: 25, CARDIO: 50, FLEXIBILIDAD: 25 },
                intensity: "MEDIA",
                preferredExerciseIds: [],
            },
            programs: SAMPLE_PROGRAMS,
            bankExercises: SAMPLE_EXERCISES,
        });

        assert.equal(result.ok, true);
        if (!result.ok) return;
        assert.equal(result.plan.exerciseIds.length, 8);
    });

    test("devuelve too-many-preferred-exercises si hay más obligatorios que exerciseCount", () => {
        const result = generator.generate({
            input: {
                name: "",
                programIds: [1],
                muscleGroupIds: [],
                exerciseCount: 2,
                typeProportions: { FUERZA: 50, CARDIO: 30, FLEXIBILIDAD: 20 },
                intensity: "MEDIA",
                preferredExerciseIds: [1, 2, 3],
            },
            programs: SAMPLE_PROGRAMS,
            bankExercises: SAMPLE_EXERCISES,
        });

        assert.deepEqual(result, {
            ok: false,
            reason: "too-many-preferred-exercises",
            preferred: 3,
            requested: 2,
        });
    });

    test("devuelve insufficient-exercises si el banco tiene menos ejercicios que los pedidos", () => {
        const result = generator.generate({
            input: {
                name: "",
                programIds: [1],
                muscleGroupIds: [],
                exerciseCount: 15,
                typeProportions: { FUERZA: 40, CARDIO: 30, FLEXIBILIDAD: 30 },
                intensity: "MEDIA",
                preferredExerciseIds: [],
            },
            programs: SAMPLE_PROGRAMS,
            bankExercises: SAMPLE_EXERCISES,
        });

        assert.deepEqual(result, {
            ok: false,
            reason: "insufficient-exercises",
            available: 10,
            requested: 15,
        });
    });
});

function createFakes(options?: {
    programs?: readonly IProgramGenerationTarget[];
    failMongoSave?: boolean;
}) {
    const savedInPostgres: INewRoutineData[] = [];
    const deletedFromPostgres: number[] = [];
    const savedInMongo = new Map<number, IRoutineStructureData>();
    let nextId = 100;

    const routines: IRoutineGateway = {
        findByIdWithAccess: async () => null,
        findManyByScope: async () => ({ routines: [], total: 0 }),
        findManyByProgram: async () => ({ routines: [], total: 0 }),
        findProgramsForGeneration: async () => options?.programs ?? SAMPLE_PROGRAMS,
        findByIdForEdit: async (): Promise<IRoutineEditState | null> => null,
        create: async (data): Promise<IRoutineSummary> => {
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
                automaticGeneration: true,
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
        update: async (_id, _data: IUpdateRoutineData): Promise<IRoutineSummary> => {
            throw new Error("No usado en las pruebas del generador automático.");
        },
        hasActiveAssignment: async () => false,
        deactivateById: async () => undefined,
        deleteById: async (routineId) => {
            deletedFromPostgres.push(routineId);
        },
        listRoutineIds: async () => [],
        // En el test no se usan as'i que no hay port que implementarlas aun
        findPendingByValidationPermission: function (idTrainer: number, pagination: IRoutinePagination): Promise<IListPendingRoutinesPage> {
            throw new Error("Function not implemented.");
        },
        registerRoutineValidation: function (idRoutine: number, idTrainer: number, approved: boolean, observations: string): Promise<IRegisterRoutineValidationResult> {
            throw new Error("Function not implemented.");
        },
        findValidationHistory: async () => ({ entries: [], total: 0 }),
        hasValidationAction: async () => false,
        markModifiedRoutineAsPending: function (idRoutine: number, idActor: number): Promise<void> {
            throw new Error("Function not implemented.");
        }
    };

    const innerStructures: IRoutineStructureGateway = {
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
    const routineStructures = new CachedRoutineStructureGateway(
        innerStructures,
        60,
        100,
    );

    const exercises: ExerciseGateway = {
        findById: async (id) => SAMPLE_EXERCISES.find((e) => e.id === id) ?? null,
        findByIds: async (ids) =>
            SAMPLE_EXERCISES.filter((e) => ids.includes(e.id)),
        findAll: async () => SAMPLE_EXERCISES,
        findByName: async () => null,
        create: async () => ({ status: "duplicate" }),
        update: async () => ({ status: "not-found" }),
        delete: async () => "not-found",
        search: async () => ({ exercises: [], total: 0 }),
    };

    const muscleGroups: MuscleGroupGateway = {
        findAll: async () =>
            [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((id) => ({
                id,
                name: `Grupo ${id}`,
            })),
        findByIds: async (ids) =>
            ids
                .filter((id) => id >= 1 && id <= 10)
                .map((id) => ({ id, name: `Grupo ${id}` })),
    };

    const interactor = new GenerateRoutineInteractor(
        routines,
        routineStructures,
        exercises,
        new MuscleGroupChecker(muscleGroups),
        new RoutineGenerationPolicy(),
        new RoutineGenerator(),
    );

    return {
        interactor,
        routineStructures,
        savedInPostgres,
        deletedFromPostgres,
        savedInMongo,
    };
}

describe("GenerateRoutineInteractor", () => {
    test("persiste en PostgreSQL y MongoDB sin selección manual y devuelve 201", async () => {
        const fakes = createFakes();
        const presenter = new GenerateRoutinePresenter();

        await fakes.interactor.execute(
            {
                actor: headTrainerActor,
                data: {
                    name: "",
                    programIds: [1],
                    muscleGroupIds: [1, 2],
                    exerciseCount: 4,
                    typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                    intensity: "MEDIA",
                    preferredExerciseIds: [],
                },
            },
            presenter,
        );

        const vm = presenter.getViewModel();
        assert.equal(vm.status, 201);
        const body = vm.body as { routine: any };
        assert.equal(body.routine.id, 100);
        assert.equal(body.routine.hasStructure, true);
        assert.equal(fakes.savedInPostgres.length, 1);
        assert.equal(fakes.savedInMongo.has(100), true);
        assert.notEqual(
            await fakes.routineStructures.findStructureByRoutineId(100),
            null,
        );
    });

    test("compensa borrando en PostgreSQL si falla la escritura en MongoDB", async () => {
        const fakes = createFakes({ failMongoSave: true });
        const presenter = new GenerateRoutinePresenter();

        await assert.rejects(
            () =>
                fakes.interactor.execute(
                    {
                        actor: trainerActor,
                        data: {
                            name: "Prueba rollback",
                            programIds: [1],
                            muscleGroupIds: [],
                            exerciseCount: 4,
                            typeProportions: {
                                FUERZA: 50,
                                CARDIO: 25,
                                FLEXIBILIDAD: 25,
                            },
                            intensity: "MEDIA",
                            preferredExerciseIds: [],
                        },
                    },
                    presenter,
                ),
            /Mongo connection failed/,
        );

        assert.deepEqual(fakes.deletedFromPostgres, [100]);
    });

    test("rechaza CLIENT y ADMIN con 403 ROUTINE_GENERATION_FORBIDDEN", async () => {
        for (const actor of [clientActor, adminActor]) {
            const fakes = createFakes();
            const presenter = new GenerateRoutinePresenter();
            await fakes.interactor.execute(
                {
                    actor,
                    data: {
                        name: "",
                        programIds: [1],
                        muscleGroupIds: [],
                        exerciseCount: 4,
                        typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                        intensity: "MEDIA",
                        preferredExerciseIds: [],
                    },
                },
                presenter,
            );
            const vm = presenter.getViewModel();
            assert.equal(vm.status, 403);
            assert.equal((vm.body as any).error.code, "ROUTINE_GENERATION_FORBIDDEN");
        }
    });

    test("rechaza entrenador sin permiso en el programa con 403", async () => {
        const fakes = createFakes({
            programs: [
                {
                    id: 1,
                    name: "Hipertrofia inicial",
                    active: true,
                    hasGenerationPermission: false,
                    muscleGroupIds: [1],
                },
            ],
        });
        const presenter = new GenerateRoutinePresenter();
        await fakes.interactor.execute(
            {
                actor: trainerActor,
                data: {
                    name: "",
                    programIds: [1],
                    muscleGroupIds: [],
                    exerciseCount: 4,
                    typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                    intensity: "MEDIA",
                    preferredExerciseIds: [],
                },
            },
            presenter,
        );
        const vm = presenter.getViewModel();
        assert.equal(vm.status, 403);
        assert.equal((vm.body as any).error.code, "ROUTINE_GENERATION_FORBIDDEN");
    });

    test("rechaza programa inactivo con 409 PROGRAM_INACTIVE", async () => {
        const fakes = createFakes({
            programs: [
                {
                    id: 1,
                    name: "Hipertrofia inicial",
                    active: false,
                    hasGenerationPermission: true,
                    muscleGroupIds: [1],
                },
            ],
        });
        const presenter = new GenerateRoutinePresenter();
        await fakes.interactor.execute(
            {
                actor: trainerActor,
                data: {
                    name: "",
                    programIds: [1],
                    muscleGroupIds: [],
                    exerciseCount: 4,
                    typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                    intensity: "MEDIA",
                    preferredExerciseIds: [],
                },
            },
            presenter,
        );
        const vm = presenter.getViewModel();
        assert.equal(vm.status, 409);
        assert.equal((vm.body as any).error.code, "PROGRAM_INACTIVE");
    });

    test("rechaza grupo muscular inexistente con 422 MUSCLE_GROUP_NOT_FOUND", async () => {
        const fakes = createFakes();
        const presenter = new GenerateRoutinePresenter();
        await fakes.interactor.execute(
            {
                actor: trainerActor,
                data: {
                    name: "",
                    programIds: [1],
                    muscleGroupIds: [999],
                    exerciseCount: 4,
                    typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                    intensity: "MEDIA",
                    preferredExerciseIds: [],
                },
            },
            presenter,
        );
        const vm = presenter.getViewModel();
        assert.equal(vm.status, 422);
        assert.equal((vm.body as any).error.code, "MUSCLE_GROUP_NOT_FOUND");
    });

    test("rechaza ejercicio preferido inexistente con 404 EXERCISE_NOT_FOUND", async () => {
        const fakes = createFakes();
        const presenter = new GenerateRoutinePresenter();
        await fakes.interactor.execute(
            {
                actor: trainerActor,
                data: {
                    name: "",
                    programIds: [1],
                    muscleGroupIds: [],
                    exerciseCount: 4,
                    typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                    intensity: "MEDIA",
                    preferredExerciseIds: [999],
                },
            },
            presenter,
        );
        const vm = presenter.getViewModel();
        assert.equal(vm.status, 404);
        assert.equal((vm.body as any).error.code, "EXERCISE_NOT_FOUND");
    });
});

describe("generateRoutineBodySchema", () => {
    test("acepta petición sin exercises ni muscleGroupIds", () => {
        const parsed = generateRoutineBodySchema.safeParse({
            programIds: [1],
            exerciseCount: 6,
            typeProportions: { FUERZA: 50, CARDIO: 30, FLEXIBILIDAD: 20 },
            intensity: "ALTA",
        });
        assert.equal(parsed.success, true);
        if (parsed.success) {
            assert.deepEqual(parsed.data.exercises, []);
            assert.deepEqual(parsed.data.muscleGroupIds, []);
            assert.equal(parsed.data.name, "");
        }
    });

    test("rechaza petición con más ejercicios seleccionados que exerciseCount", () => {
        const parsed = generateRoutineBodySchema.safeParse({
            programIds: [1],
            exerciseCount: 2,
            exercises: [{ idExercise: 1 }, { idExercise: 2 }, { idExercise: 3 }],
            typeProportions: { FUERZA: 50, CARDIO: 30, FLEXIBILIDAD: 20 },
            intensity: "ALTA",
        });
        assert.equal(parsed.success, false);
    });
});
