/**
 * Pruebas de integración de la modificación manual de rutinas
 * (PUT /api/routines/:id y su alias PUT /api/routines/:id/manual).
 *
 * Requisitos:
 *   - PostgreSQL y MongoDB levantados y con los datos de ejemplo (`make db-seed` y `make mongo-seed`).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * La suite crea una rutina auxiliar y la elimina al terminar, tanto de
 * PostgreSQL como de MongoDB, para no contaminar ejecuciones posteriores.
 *
 * Ejecutar:
 *   npm run test:manual-routine-edit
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

interface ManualExercise {
    exerciseId: number;
    order: number;
    sets: number | null;
    repetitions: number | null;
    time: number | null;
}

interface ManualBlock {
    type: string;
    order: number;
    duration: number | null;
    repetitions: number | null;
    rest: number | null;
    exercises: ManualExercise[];
    blocks: ManualBlock[];
}

interface ManualStructure {
    version: number;
    blocks: ManualBlock[];
}

function structureFor(exerciseIds: readonly number[]): ManualStructure {
    return {
        version: 1,
        blocks: [
            {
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
            },
        ],
    };
}

function body(overrides: Record<string, unknown> = {}) {
    const exerciseIds = (overrides.exerciseIds as number[] | undefined) ??
        [1, 2, 3];
    return {
        name: `Rutina Editada ${uniqueSuffix()}`,
        programIds: [1],
        exerciseIds,
        structure: structureFor(exerciseIds),
        force: false,
        ...overrides,
    };
}

async function createRoutine(token: string): Promise<number> {
    const response = await request("POST", "/api/routines/manual", {
        token,
        body: body({ name: `Rutina Base ${uniqueSuffix()}` }),
    });
    const id = response.body?.routine?.id;
    assert.equal(response.status, 201, JSON.stringify(response.body));
    assert.equal(typeof id, "number");
    createdRoutineIds.push(id);
    return id;
}

describe("PUT /api/routines/:id", () => {
    let routineId = 0;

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
        routineId = await createRoutine(sessions.headTrainer);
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
        const response = await request("PUT", `/api/routines/${routineId}`, {
            body: body(),
        });
        assertError(response, 401, "AUTHENTICATION_REQUIRED");
    });

    test("rechaza CLIENT con 403 ROUTINE_GENERATION_FORBIDDEN", async () => {
        const response = await request("PUT", `/api/routines/${routineId}`, {
            token: sessions.client9,
            body: body(),
        });
        assertError(response, 403, "ROUTINE_GENERATION_FORBIDDEN");
    });

    test("devuelve 404 si la rutina no existe", async () => {
        const response = await request("PUT", "/api/routines/999999", {
            token: sessions.headTrainer,
            body: body(),
        });
        assertError(response, 404, "ROUTINE_NOT_FOUND");
    });

    test("rechaza un entrenador sin permiso en los programas actuales", async () => {
        // La rutina auxiliar pertenece al programa 1; trainer7 solo puede
        // generar en el programa 2.
        const response = await request("PUT", `/api/routines/${routineId}`, {
            token: sessions.trainer7,
            body: body(),
        });
        assertError(response, 403, "ROUTINE_ACCESS_DENIED");
    });

    test("solo el creador puede modificar la rutina", async () => {
        // Rutina creada por trainer7 en el programa 2, donde el jefe de sala
        // también tiene permiso de generación: el rechazo debe venir del
        // creador, no de los permisos de programa.
        const created = await request("POST", "/api/routines/manual", {
            token: sessions.trainer7,
            body: body({
                name: `Rutina de entrenador ${uniqueSuffix()}`,
                programIds: [2],
                force: true,
            }),
        });
        assert.equal(created.status, 201, JSON.stringify(created.body));
        const trainerRoutineId = created.body.routine.id as number;
        createdRoutineIds.push(trainerRoutineId);

        const response = await request(
            "PUT",
            `/api/routines/${trainerRoutineId}`,
            {
                token: sessions.headTrainer,
                body: body({ programIds: [2], force: true }),
            },
        );
        assertError(response, 403, "ROUTINE_ACCESS_DENIED");
    });

    test("exige todos los campos obligatorios", async () => {
        const response = await request("PUT", `/api/routines/${routineId}`, {
            token: sessions.headTrainer,
            body: body({ name: "" }),
        });
        assertError(response, 400, "INVALID_DATA");
    });

    test("rechaza programas nuevos sin permiso de generación", async () => {
        const response = await request("PUT", `/api/routines/${routineId}`, {
            token: sessions.headTrainer,
            body: body({ programIds: [2] }),
        });
        assertError(response, 403, "ROUTINE_GENERATION_FORBIDDEN");
    });

    test("rechaza modificar una rutina ya aprobada con 409", async () => {
        const approvedId = await createRoutine(sessions.headTrainer!);
        await prisma.validateRoutine.create({
            data: {
                idValdidator: 6,
                idRoutine: approvedId,
                approved: true,
                observations: "Aprobada para la prueba de edición",
            },
        });

        const before = await prisma.routine.findUniqueOrThrow({
            where: { idRoutine: approvedId },
            select: { name: true },
        });
        const response = await request("PUT", `/api/routines/${approvedId}`, {
            token: sessions.headTrainer,
            body: body({ name: "No debe guardarse en aprobada" }),
        });
        assertError(response, 409, "ROUTINE_ALREADY_ACCEPTED");

        const after = await prisma.routine.findUniqueOrThrow({
            where: { idRoutine: approvedId },
            select: { name: true },
        });
        assert.equal(after.name, before.name);
    });

    test("permite modificar una rutina rechazada", async () => {
        const rejectedId = await createRoutine(sessions.headTrainer!);
        await prisma.validateRoutine.create({
            data: {
                idValdidator: 6,
                idRoutine: rejectedId,
                approved: false,
                observations: "Rechazada para la prueba de edición",
            },
        });

        const name = `Rutina Rechazada Corregida ${uniqueSuffix()}`;
        const response = await request("PUT", `/api/routines/${rejectedId}`, {
            token: sessions.headTrainer,
            body: body({ name }),
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routine.name, name);

        // La modificación de una rutina rechazada la deja pendiente: se borra
        // su fila de Validar_Rutina y se registra el evento en el historial.
        const validation = await prisma.validateRoutine.findUnique({
            where: { idRoutine: rejectedId },
        });
        assert.equal(validation, null);

        const history = await prisma.routineValidationHistory.findFirst({
            where: { idRoutine: rejectedId },
            orderBy: { idValidation: "desc" },
        });
        assert.equal(history?.state, "Pendiente");
        assert.equal(history?.idActor, 6);
    });

    test("rechaza una estructura con ejercicios no seleccionados sin persistir cambios", async () => {
        const before = await prisma.routine.findUniqueOrThrow({
            where: { idRoutine: routineId },
            select: { name: true },
        });
        const structure = structureFor([1, 2, 3]);
        structure.blocks[0]!.exercises.push({
            exerciseId: 5,
            order: 4,
            sets: 3,
            repetitions: 10,
            time: null,
        });

        const response = await request("PUT", `/api/routines/${routineId}`, {
            token: sessions.headTrainer,
            body: body({ name: "No debe guardarse", structure }),
        });
        assertError(response, 400, "INVALID_ROUTINE_DATA");

        const after = await prisma.routine.findUniqueOrThrow({
            where: { idRoutine: routineId },
            select: { name: true },
        });
        assert.equal(after.name, before.name);
    });

    test("rechaza una selección que no cubre el 70% salvo con force", async () => {
        // El ejercicio 3 solo cubre 2 de los 6 grupos del programa 1.
        const rejected = await request("PUT", `/api/routines/${routineId}`, {
            token: sessions.headTrainer,
            body: body({ exerciseIds: [3] }),
        });
        assertError(rejected, 422, "INSUFFICIENT_MUSCLE_COVERAGE");

        const forced = await request("PUT", `/api/routines/${routineId}`, {
            token: sessions.headTrainer,
            body: body({
                name: `Rutina Forzada ${uniqueSuffix()}`,
                exerciseIds: [3],
                force: true,
            }),
        });
        assert.equal(forced.status, 200, JSON.stringify(forced.body));
        assert.equal(forced.body.routine.parameters.exercisesNumber, 1);
    });

    test("actualiza nombre, parámetros y estructura en PostgreSQL y MongoDB", async () => {
        const beforeCount = await prisma.routine.count();
        const name = `Rutina Actualizada ${uniqueSuffix()}`;
        // Tres ejercicios de fuerza y uno de cardio: 75% / 25%.
        const exerciseIds = [1, 2, 3, 5];

        const response = await request("PUT", `/api/routines/${routineId}`, {
            token: sessions.headTrainer,
            body: body({ name, exerciseIds }),
        });
        const updated = response.body?.routine;

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(updated.id, routineId);
        assert.equal(updated.name, name);
        assert.equal(updated.parameters.exercisesNumber, 4);
        assert.equal(updated.parameters.strength, 0.75);
        assert.equal(updated.parameters.cardio, 0.25);
        assert.equal(updated.parameters.flexibility, 0);
        assert.equal(updated.hasStructure, true);
        assert.equal(updated.blocks[0].exercises.length, 4);

        // No se crea una rutina nueva: se modifica la existente.
        assert.equal(await prisma.routine.count(), beforeCount);

        const persisted = await prisma.routine.findUniqueOrThrow({
            where: { idRoutine: routineId },
            select: {
                name: true,
                strength: true,
                cardio: true,
                exercisesNumber: true,
                includesExercises: { select: { idExercise: true } },
            },
        });
        assert.equal(persisted.name, name);
        assert.equal(Number(persisted.strength), 0.75);
        assert.equal(Number(persisted.cardio), 0.25);
        assert.equal(persisted.exercisesNumber, 4);
        assert.deepEqual(
            persisted.includesExercises.map((e) => e.idExercise).sort(),
            [1, 2, 3, 5],
        );

        const getResponse = await request(
            "GET",
            `/api/routines/${routineId}?blocks=true`,
            { token: sessions.headTrainer },
        );
        assert.equal(getResponse.status, 200, JSON.stringify(getResponse.body));
        assert.equal(getResponse.body.routine.name, name);
        assert.equal(
            getResponse.body.routine.blocks[0].exercises.length,
            4,
        );
    });

    test("el alias PUT /api/routines/:id/manual aplica la misma lógica", async () => {
        const name = `Rutina Alias ${uniqueSuffix()}`;
        const response = await request(
            "PUT",
            `/api/routines/${routineId}/manual`,
            {
                token: sessions.headTrainer,
                body: body({ name }),
            },
        );

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routine.name, name);
    });
});
