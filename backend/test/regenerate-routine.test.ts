/**
 * Pruebas de integración de la regeneración automática de rutinas
 * (POST /api/routines/:id/regenerate).
 *
 * Requisitos:
 *   - PostgreSQL y MongoDB levantados y con los datos de ejemplo (`make db-seed` y `make mongo-seed`).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * La suite crea una rutina y la elimina al terminar, tanto de PostgreSQL como
 * de MongoDB, para no contaminar ejecuciones posteriores.
 *
 * Ejecutar:
 *   npm run test:regenerate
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
let routineId = 0;

function body(overrides: Record<string, unknown> = {}) {
    return {
        programIds: [1],
        exerciseCount: 4,
        typeProportions: { FUERZA: 50, CARDIO: 25, FLEXIBILIDAD: 25 },
        intensity: "MEDIA",
        ...overrides,
    };
}

describe("POST /api/routines/:id/regenerate", () => {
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

        const created = await request("POST", "/api/routines", {
            token: sessions.headTrainer,
            body: body({ name: `Rutina base ${uniqueSuffix()}` }),
        });
        assert.equal(created.status, 201, JSON.stringify(created.body));
        routineId = created.body.routine.id;
        createdRoutineIds.push(routineId);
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
                    await model.deleteMany({ _id: { $in: createdRoutineIds } });
                } finally {
                    await closeMongo(connection);
                }
            }
        }

        await prisma.$disconnect();
    });

    test("requiere autenticación", async () => {
        const response = await request(
            "POST",
            `/api/routines/${routineId}/regenerate`,
            { body: body() },
        );
        assertError(response, 401, "AUTHENTICATION_REQUIRED");
    });

    test("rechaza CLIENT con 403 ROUTINE_GENERATION_FORBIDDEN", async () => {
        const response = await request(
            "POST",
            `/api/routines/${routineId}/regenerate`,
            { token: sessions.client9, body: body() },
        );
        assertError(response, 403, "ROUTINE_GENERATION_FORBIDDEN");
    });

    test("solo el creador puede regenerar una rutina", async () => {
        // Rutina creada por trainer7 en el programa 2, donde el jefe de sala
        // también tiene permiso de generación: el rechazo debe venir del
        // creador, no de los permisos de programa.
        const generationBody = {
            programIds: [2],
            exerciseCount: 2,
            typeProportions: { FUERZA: 100, CARDIO: 0, FLEXIBILIDAD: 0 },
            intensity: "MEDIA",
        };
        const created = await request("POST", "/api/routines", {
            token: sessions.trainer7,
            body: generationBody,
        });
        assert.equal(created.status, 201, JSON.stringify(created.body));
        const trainerRoutineId = created.body.routine.id as number;
        createdRoutineIds.push(trainerRoutineId);

        const response = await request(
            "POST",
            `/api/routines/${trainerRoutineId}/regenerate`,
            {
                token: sessions.headTrainer,
                body: generationBody,
            },
        );
        assertError(response, 403, "ROUTINE_ACCESS_DENIED");
    });

    test("devuelve 404 si la rutina no existe", async () => {
        const response = await request(
            "POST",
            "/api/routines/999999/regenerate",
            { token: sessions.headTrainer, body: body() },
        );
        assertError(response, 404, "ROUTINE_NOT_FOUND");
    });

    test("rechaza datos inválidos", async () => {
        const response = await request(
            "POST",
            `/api/routines/${routineId}/regenerate`,
            {
                token: sessions.headTrainer,
                body: body({ exerciseCount: 0 }),
            },
        );
        assertError(response, 400, "INVALID_DATA");
    });

    test("no regenera una rutina aprobada", async () => {
        // Se crea una rutina propia y se marca como aprobada: la rutina 1 del
        // seed pertenece también a un programa donde el jefe de sala no puede
        // generar, así que el rechazo llegaría antes por permisos.
        const created = await request("POST", "/api/routines", {
            token: sessions.headTrainer,
            body: body({ name: `Rutina aprobada ${uniqueSuffix()}` }),
        });
        assert.equal(created.status, 201, JSON.stringify(created.body));
        const approvedId = created.body.routine.id as number;
        createdRoutineIds.push(approvedId);

        await prisma.validateRoutine.create({
            data: {
                idValdidator: 6,
                idRoutine: approvedId,
                approved: true,
                observations: "Aprobada para la prueba de regeneración",
            },
        });

        const response = await request(
            "POST",
            `/api/routines/${approvedId}/regenerate`,
            { token: sessions.headTrainer, body: body() },
        );
        assertError(response, 409, "ROUTINE_ALREADY_ACCEPTED");
    });

    test("regenera una rutina pendiente y permite cambiar el nombre", async () => {
        const before = await prisma.routineValidationHistory.count({
            where: { idRoutine: routineId },
        });
        const name = `Rutina regenerada ${uniqueSuffix()}`;

        const response = await request(
            "POST",
            `/api/routines/${routineId}/regenerate`,
            {
                token: sessions.headTrainer,
                body: body({ name, exerciseCount: 5 }),
            },
        );

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routine.name, name);
        assert.equal(response.body.routine.parameters.exercisesNumber, 5);
        assert.equal(response.body.routine.hasStructure, true);
        assert.ok(
            Array.isArray(response.body.routine.blocks) &&
                response.body.routine.blocks.length >= 1,
        );

        // Una rutina pendiente no agrega otro evento al historial.
        const after = await prisma.routineValidationHistory.count({
            where: { idRoutine: routineId },
        });
        assert.equal(after, before);
    });

    test("una rutina rechazada se puede regenerar y vuelve a quedar pendiente", async () => {
        const rejected = await request(
            "POST",
            `/api/validation/routines/${routineId}/reject`,
            {
                token: sessions.headTrainer,
                body: { observations: "Ajustar y regenerar" },
            },
        );
        assert.equal(rejected.status, 200, JSON.stringify(rejected.body));

        const response = await request(
            "POST",
            `/api/routines/${routineId}/regenerate`,
            {
                token: sessions.headTrainer,
                body: body({ name: `Rutina tras rechazo ${uniqueSuffix()}` }),
            },
        );
        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routine.validation.status, "Pendiente");

        const validation = await prisma.validateRoutine.findUnique({
            where: { idRoutine: routineId },
        });
        assert.equal(validation, null);

        const latest = await prisma.routineValidationHistory.findFirst({
            where: { idRoutine: routineId },
            orderBy: { idValidation: "desc" },
        });
        assert.equal(latest?.state, "Pendiente");
        assert.equal(latest?.idActor, 6);
    });
});
