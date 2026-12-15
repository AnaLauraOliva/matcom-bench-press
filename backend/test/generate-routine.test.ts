/**
 * Pruebas de integración del generador automático de rutinas (POST /api/routines).
 *
 * Requisitos:
 *   - PostgreSQL y MongoDB levantados y con los datos de ejemplo (`make db-seed` y `make mongo-seed`).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * La suite genera rutinas reales y las elimina al terminar, tanto de
 * PostgreSQL como de MongoDB, para no contaminar ejecuciones posteriores.
 *
 * Ejecutar:
 *   npm run test:generate-routine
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

describe("POST /api/routines", () => {
    before(async () => {
        sessions.admin = await login(
            SEED_USERS.admin.email,
            SEED_USERS.admin.password,
        );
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
        const response = await request("POST", "/api/routines", {
            body: {
                programIds: [1],
                exerciseCount: 4,
                typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                intensity: "MEDIA",
            },
        });
        assertError(response, 401, "AUTHENTICATION_REQUIRED");
    });

    test("rechaza CLIENT con 403 ROUTINE_GENERATION_FORBIDDEN", async () => {
        const response = await request("POST", "/api/routines", {
            token: sessions.client9,
            body: {
                programIds: [1],
                exerciseCount: 4,
                typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                intensity: "MEDIA",
            },
        });
        assertError(response, 403, "ROUTINE_GENERATION_FORBIDDEN");
    });

    test("rechaza entrenador sin permiso de generación en el programa", async () => {
        // trainer7 solo tiene permiso en el programa 2, no en el 1.
        const response = await request("POST", "/api/routines", {
            token: sessions.trainer7,
            body: {
                programIds: [1],
                exerciseCount: 4,
                typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                intensity: "MEDIA",
            },
        });
        assertError(response, 403, "ROUTINE_GENERATION_FORBIDDEN");
    });

    test("rechaza petición con más ejercicios obligatorios que exerciseCount", async () => {
        const response = await request("POST", "/api/routines", {
            token: sessions.headTrainer,
            body: {
                programIds: [1],
                exerciseCount: 2,
                exercises: [{ idExercise: 1 }, { idExercise: 2 }, { idExercise: 3 }],
                typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                intensity: "MEDIA",
            },
        });
        assertError(response, 400, "INVALID_DATA");
    });

    test("genera automáticamente una rutina sin enviar ejercicios seleccionados y persiste en PostgreSQL + MongoDB", async () => {
        const name = `Rutina Auto ${uniqueSuffix()}`;
        const createResponse = await request("POST", "/api/routines", {
            token: sessions.headTrainer,
            body: {
                name,
                programIds: [1],
                muscleGroupIds: [1, 2, 6],
                exerciseCount: 6,
                typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
                intensity: "ALTA",
            },
        });

        const created = createResponse.body?.routine;
        if (typeof created?.id === "number") {
            createdRoutineIds.push(created.id);
        }

        assert.equal(
            createResponse.status,
            201,
            JSON.stringify(createResponse.body),
        );
        assert.equal(created.name, name);
        assert.equal(created.parameters.exercisesNumber, 6);
        assert.equal(created.hasStructure, true);
        assert.equal(created.automaticGeneration, true);
        assert.ok(Array.isArray(created.blocks) && created.blocks.length >= 2);

        const persistent = await prisma.routine.findUnique({
            where: { idRoutine: created.id },
            select: { automaticGeneration: true },
        });
        assert.equal(persistent?.automaticGeneration, true);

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
});
