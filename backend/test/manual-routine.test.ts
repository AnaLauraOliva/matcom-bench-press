/**
 * Pruebas de integración de la creación manual de rutinas (POST /api/routines/manual).
 *
 * Requisitos:
 *   - PostgreSQL y MongoDB levantados y con los datos de ejemplo (`make db-seed` y `make mongo-seed`).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * La suite crea rutinas reales y las elimina al terminar, tanto de PostgreSQL
 * como de MongoDB, para no contaminar ejecuciones posteriores.
 *
 * Ejecutar:
 *   npm run test:manual-routine
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import { closeMongo, connectMongo } from "../src/infrastructure/database/mongo/connect-mongo.js";
import { createRoutineStructureModel } from "../src/infrastructure/database/mongo/routine-structure-schema.js";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import {
    assertError,
    login,
    request,
    SEED_USERS,
    uniqueSuffix,
} from "./support/api.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const sessions: Record<string, string> = {};
const createdRoutineIds: number[] = [];

// Estructura manual reutilizable. Programa 1 (Hipertrofia inicial) cubre los
// grupos 1, 2, 4, 5, 6 y 8.
const COVERING_EXERCISE_IDS = [1, 2, 3];

interface ManualStructureExercise {
    exerciseId: number;
    order: number;
    sets: number | null;
    repetitions: number | null;
    time: number | null;
}

interface ManualStructureBlock {
    type: string;
    order: number;
    duration: number | null;
    repetitions: number | null;
    rest: number | null;
    exercises: ManualStructureExercise[];
    blocks: ManualStructureBlock[];
}

interface ManualStructure {
    version: number;
    blocks: ManualStructureBlock[];
}

function coveringStructure(): ManualStructure {
    return {
        version: 1,
        blocks: [
            {
                type: "Calentamiento",
                order: 1,
                duration: 600,
                repetitions: null,
                rest: null,
                exercises: [
                    {
                        exerciseId: 1,
                        order: 1,
                        sets: null,
                        repetitions: null,
                        time: 600,
                    },
                ],
                blocks: [],
            },
            {
                type: "Serie",
                order: 2,
                duration: null,
                repetitions: 8,
                rest: 60,
                exercises: [
                    {
                        exerciseId: 2,
                        order: 1,
                        sets: 4,
                        repetitions: 8,
                        time: null,
                    },
                    {
                        exerciseId: 3,
                        order: 2,
                        sets: 3,
                        repetitions: 12,
                        time: null,
                    },
                ],
                blocks: [],
            },
        ],
    };
}

function body(overrides: Record<string, unknown> = {}) {
    return {
        name: `Rutina Manual ${uniqueSuffix()}`,
        programIds: [1],
        exerciseIds: COVERING_EXERCISE_IDS,
        structure: coveringStructure(),
        force: false,
        ...overrides,
    };
}

describe("POST /api/routines/manual", () => {
    before(async () => {
        sessions.headTrainer = await login(
            SEED_USERS.headTrainer.email,
            SEED_USERS.headTrainer.password,
        );
        sessions.trainer7 = await login(
            SEED_USERS.trainer7.email,
            SEED_USERS.trainer7.password,
        );
        sessions.client9 = await login(
            SEED_USERS.client9.email,
            SEED_USERS.client9.password,
        );
    });

    after(async () => {
        if (createdRoutineIds.length > 0) {
            const idRoutine = { in: createdRoutineIds };

            await prisma.validateRoutine.deleteMany({ where: { idRoutine } });
            await prisma.assignedRoutine.deleteMany({ where: { idRoutine } });
            await prisma.adjustmentRequest.deleteMany({ where: { idRoutine } });
            await prisma.includesExercise.deleteMany({ where: { idRoutine } });
            await prisma.routineBelongProgram.deleteMany({ where: { idRoutine } });
            await prisma.routine.deleteMany({ where: { idRoutine } });

            const mongoUri = process.env.MONGODB_URI;
            if (mongoUri) {
                const connection = await connectMongo(mongoUri);
                try {
                    const model = createRoutineStructureModel(connection);
                    await model.deleteMany({
                        _id: { $in: createdRoutineIds },
                    });
                } finally {
                    await closeMongo(connection);
                }
            }
        }

        await prisma.$disconnect();
    });

    test("requiere autenticación", async () => {
        const response = await request("POST", "/api/routines/manual", {
            body: body(),
        });
        assertError(response, 401, "AUTHENTICATION_REQUIRED");
    });

    test("rechaza CLIENT con 403 ROUTINE_GENERATION_FORBIDDEN", async () => {
        const response = await request("POST", "/api/routines/manual", {
            token: sessions.client9,
            body: body(),
        });
        assertError(response, 403, "ROUTINE_GENERATION_FORBIDDEN");
    });

    test("rechaza entrenador sin permiso de generación en el programa", async () => {
        // trainer7 solo tiene permiso en el programa 2, no en el 1.
        const response = await request("POST", "/api/routines/manual", {
            token: sessions.trainer7,
            body: body(),
        });
        assertError(response, 403, "ROUTINE_GENERATION_FORBIDDEN");
    });

    test("exige todos los campos obligatorios", async () => {
        const response = await request("POST", "/api/routines/manual", {
            token: sessions.headTrainer,
            body: body({ name: "" }),
        });
        assertError(response, 400, "INVALID_DATA");
    });

    test("rechaza una selección que no cubre el 70% de los grupos del programa", async () => {
        // El ejercicio 4 solo cubre el grupo 4 de los 6 del programa 1.
        const response = await request("POST", "/api/routines/manual", {
            token: sessions.headTrainer,
            body: body({
                exerciseIds: [4],
                structure: {
                    version: 1,
                    blocks: [
                        {
                            type: "Serie",
                            order: 1,
                            duration: null,
                            repetitions: 10,
                            rest: 60,
                            exercises: [
                                {
                                    exerciseId: 4,
                                    order: 1,
                                    sets: 3,
                                    repetitions: 10,
                                    time: null,
                                },
                            ],
                            blocks: [],
                        },
                    ],
                },
            }),
        });
        assertError(response, 422, "INSUFFICIENT_MUSCLE_COVERAGE");
    });

    test("permite guardar con force=true aunque no cubra el 70%", async () => {
        const name = `Rutina Forzada ${uniqueSuffix()}`;
        const response = await request("POST", "/api/routines/manual", {
            token: sessions.headTrainer,
            body: body({
                name,
                exerciseIds: [4],
                force: true,
                structure: {
                    version: 1,
                    blocks: [
                        {
                            type: "Serie",
                            order: 1,
                            duration: null,
                            repetitions: 10,
                            rest: 60,
                            exercises: [
                                {
                                    exerciseId: 4,
                                    order: 1,
                                    sets: 3,
                                    repetitions: 10,
                                    time: null,
                                },
                            ],
                            blocks: [],
                        },
                    ],
                },
            }),
        });

        const created = response.body?.routine;
        if (typeof created?.id === "number") {
            createdRoutineIds.push(created.id);
        }

        assert.equal(response.status, 201, JSON.stringify(response.body));
        assert.equal(created.parameters.exercisesNumber, 1);
        assert.equal(created.parameters.strength, 1);
        assert.equal(created.hasStructure, true);
    });

    test("crea la rutina manual, calcula parámetros y persiste en PostgreSQL + MongoDB", async () => {
        const name = `Rutina Manual Integración ${uniqueSuffix()}`;
        const response = await request("POST", "/api/routines/manual", {
            token: sessions.headTrainer,
            body: body({ name }),
        });

        const created = response.body?.routine;
        if (typeof created?.id === "number") {
            createdRoutineIds.push(created.id);
        }

        assert.equal(response.status, 201, JSON.stringify(response.body));
        assert.equal(created.name, name);
        // Los tres ejercicios elegidos son de fuerza: los parámetros se
        // calculan en el servidor a partir de la selección.
        assert.equal(created.parameters.exercisesNumber, 3);
        assert.equal(created.parameters.strength, 1);
        assert.equal(created.parameters.cardio, 0);
        assert.equal(created.parameters.flexibility, 0);
        assert.equal(created.hasStructure, true);
        assert.equal(created.structureVersion, 1);
        assert.equal(created.blocks.length, 2);
        assert.equal(created.automaticGeneration, false);

        const persistent = await prisma.routine.findUnique({
            where: { idRoutine: created.id },
            select: { automaticGeneration: true },
        });
        assert.equal(persistent?.automaticGeneration, false);

        const getResponse = await request(
            "GET",
            `/api/routines/${created.id}?blocks=true`,
            { token: sessions.headTrainer },
        );
        assert.equal(getResponse.status, 200, JSON.stringify(getResponse.body));
        assert.equal(getResponse.body.routine.hasStructure, true);
        assert.equal(
            getResponse.body.routine.blocks.length,
            created.blocks.length,
        );
    });

    test("no persiste nada si la estructura incluye ejercicios no seleccionados", async () => {
        const beforeCount = await prisma.routine.count();
        const structure = coveringStructure();
        structure.blocks[1]!.exercises.push({
            exerciseId: 4,
            order: 3,
            sets: 3,
            repetitions: 10,
            time: null,
        });

        const response = await request("POST", "/api/routines/manual", {
            token: sessions.headTrainer,
            body: body({ structure }),
        });

        assertError(response, 400, "INVALID_ROUTINE_DATA");
        assert.equal(await prisma.routine.count(), beforeCount);
    });
});
