/**
 * Pruebas de integración del rechazo de rutinas.
 *
 * Requisitos:
 *   - PostgreSQL levantado y con los datos de ejemplo (`make db-seed`).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * La suite crea rutinas y un programa temporales y los elimina al terminar.
 *
 * Ejecutar:
 *   npm run test:reject
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import { assertError, login, request, SEED_USERS } from "./support/api.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const createdRoutineIds: number[] = [];
const sessions: Record<string, string> = {};

let pendingId = 0;
let alreadyAcceptedId = 0;
let alreadyRejectedId = 0;
let noPermissionRoutineId = 0;
let noPermissionProgramId = 0;
let partialPermissionRoutineId = 0;

async function createRoutine(
    name: string,
    idCreator: number,
    programIds: readonly number[],
): Promise<number> {
    const routine = await prisma.routine.create({
        data: {
            name,
            strength: 1,
            cardio: 0,
            flexibility: 0,
            exercisesNumber: 1,
            idCreator,
        },
    });
    createdRoutineIds.push(routine.idRoutine);
    await prisma.routineBelongProgram.createMany({
        data: programIds.map((idProgram) => ({
            idProgram,
            idRoutine: routine.idRoutine,
        })),
    });
    return routine.idRoutine;
}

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

    const suffix = `${Date.now()}-${process.pid}`;

    pendingId = await createRoutine(
        `Rutina por rechazar ${suffix}`,
        7,
        [1],
    );

    alreadyAcceptedId = await createRoutine(
        `Rutina rechazada ya aceptada ${suffix}`,
        7,
        [1],
    );
    await prisma.validateRoutine.create({
        data: {
            idValdidator: 6,
            idRoutine: alreadyAcceptedId,
            approved: true,
            observations: "Validación aprobada de la suite de rechazo",
        },
    });

    alreadyRejectedId = await createRoutine(
        `Rutina rechazada ya rechazada ${suffix}`,
        7,
        [1],
    );
    await prisma.validateRoutine.create({
        data: {
            idValdidator: 6,
            idRoutine: alreadyRejectedId,
            approved: false,
            observations: "Validación rechazada de la suite de rechazo",
        },
    });

    const program = await prisma.trainingProgram.create({
        data: {
            name: `Programa sin permiso de rechazo ${suffix}`,
            objective: "Programa temporal para probar el rechazo",
            description: "Programa temporal creado por la suite de rechazo",
        },
    });
    noPermissionProgramId = program.idProgram;
    noPermissionRoutineId = await createRoutine(
        `Rutina sin permiso de rechazo ${suffix}`,
        7,
        [noPermissionProgramId],
    );

    // Un programa permitido y otro sin permiso: la regla exige permiso en todos.
    partialPermissionRoutineId = await createRoutine(
        `Rutina con permiso parcial de rechazo ${suffix}`,
        7,
        [1, noPermissionProgramId],
    );
});

after(async () => {
    if (createdRoutineIds.length > 0) {
        await prisma.validateRoutine.deleteMany({
            where: { idRoutine: { in: createdRoutineIds } },
        });
        await prisma.routineBelongProgram.deleteMany({
            where: { idRoutine: { in: createdRoutineIds } },
        });
        await prisma.routine.deleteMany({
            where: { idRoutine: { in: createdRoutineIds } },
        });
    }
    if (noPermissionProgramId !== 0) {
        await prisma.trainingProgram.delete({
            where: { idProgram: noPermissionProgramId },
        });
    }
    await prisma.$disconnect();
});

function rejectPath(idRoutine: number): string {
    return `/api/validation/routines/${idRoutine}/reject`;
}

const OBSERVATIONS = "Ajustar la selección de ejercicios y volver a presentar.";

describe("POST /api/validation/routines/:id/reject", () => {
    test("sin sesión responde 401 AUTHENTICATION_REQUIRED", async () => {
        const response = await request("POST", rejectPath(pendingId), {
            body: { observations: OBSERVATIONS },
        });
        assertError(response, 401, "AUTHENTICATION_REQUIRED");
    });

    test("ADMIN no puede rechazar rutinas", async () => {
        const response = await request("POST", rejectPath(pendingId), {
            token: sessions.admin,
            body: { observations: OBSERVATIONS },
        });
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            "No tienes permiso de rechazar rutinas.",
        );
    });

    test("TRAINER no puede rechazar rutinas", async () => {
        const response = await request("POST", rejectPath(pendingId), {
            token: sessions.trainer7,
            body: { observations: OBSERVATIONS },
        });
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            "No tienes permiso de rechazar rutinas.",
        );
    });

    test("CLIENT no puede rechazar rutinas", async () => {
        const response = await request("POST", rejectPath(pendingId), {
            token: sessions.client9,
            body: { observations: OBSERVATIONS },
        });
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            "No tienes permiso de rechazar rutinas.",
        );
    });

    test("el HEAD_TRAINER necesita permiso de validar en todos los programas de la rutina", async () => {
        const response = await request(
            "POST",
            rejectPath(noPermissionRoutineId),
            {
                token: sessions.headTrainer,
                body: { observations: OBSERVATIONS },
            },
        );
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            `No tienes permiso para validar la rutina ${noPermissionRoutineId}.`,
        );
    });

    test("no rechaza una rutina si le falta permiso en alguno de sus programas", async () => {
        const response = await request(
            "POST",
            rejectPath(partialPermissionRoutineId),
            {
                token: sessions.headTrainer,
                body: { observations: OBSERVATIONS },
            },
        );
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            `No tienes permiso para validar la rutina ${partialPermissionRoutineId}.`,
        );
    });

    test("una rutina inexistente responde 404 ROUTINE_NOT_FOUND", async () => {
        const response = await request("POST", rejectPath(999999999), {
            token: sessions.headTrainer,
            body: { observations: OBSERVATIONS },
        });
        assertError(response, 404, "ROUTINE_NOT_FOUND");
    });

    test("rechaza un identificador no numérico", async () => {
        const response = await request(
            "POST",
            "/api/validation/routines/abc/reject",
            { token: sessions.headTrainer, body: { observations: OBSERVATIONS } },
        );
        assertError(response, 400, "INVALID_DATA");
    });

    test("las observaciones son obligatorias", async () => {
        const missing = await request("POST", rejectPath(pendingId), {
            token: sessions.headTrainer,
            body: {},
        });
        assertError(missing, 400, "INVALID_DATA");

        const blank = await request("POST", rejectPath(pendingId), {
            token: sessions.headTrainer,
            body: { observations: "   " },
        });
        assertError(blank, 400, "INVALID_DATA");
    });

    test("un HEAD_TRAINER con permiso rechaza y devuelve los datos de la validación", async () => {
        const response = await request("POST", rejectPath(pendingId), {
            token: sessions.headTrainer,
            body: { observations: OBSERVATIONS },
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.id, pendingId);
        assert.equal(typeof response.body.name, "string");
        assert.ok(!Number.isNaN(Date.parse(response.body.validationDate)));
        assert.deepEqual(response.body.validator, {
            id: 6,
            name: "Satoru Gojo",
        });
        assert.equal(response.body.observations, OBSERVATIONS);

        const validation = await prisma.validateRoutine.findUnique({
            where: { idRoutine: pendingId },
        });
        assert.ok(validation);
        assert.equal(validation.idValdidator, 6);
        assert.equal(validation.approved, false);
        assert.equal(validation.observations, OBSERVATIONS);
    });

    test("no se puede rechazar una rutina ya aceptada", async () => {
        const response = await request("POST", rejectPath(alreadyAcceptedId), {
            token: sessions.headTrainer,
            body: { observations: OBSERVATIONS },
        });
        assertError(response, 409, "ROUTINE_ALREADY_ACCEPTED");
    });

    test("no se puede rechazar una rutina ya rechazada", async () => {
        const response = await request("POST", rejectPath(alreadyRejectedId), {
            token: sessions.headTrainer,
            body: { observations: OBSERVATIONS },
        });
        assertError(response, 409, "ROUTINE_ALREADY_REJECTED");
    });
});
