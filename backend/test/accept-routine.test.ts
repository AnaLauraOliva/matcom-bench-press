/**
 * Pruebas de integración de la aceptación de rutinas.
 *
 * Requisitos:
 *   - PostgreSQL levantado y con los datos de ejemplo (`make db-seed`).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * La suite crea rutinas y un programa temporales y los elimina al terminar.
 *
 * Ejecutar:
 *   npm run test:accept
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import { connectMongo } from "../src/infrastructure/database/mongo/connect-mongo.js";
import { createRoutineStructureModel } from "../src/infrastructure/database/mongo/routine-structure-schema.js";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import { assertError, login, request, SEED_USERS } from "./support/api.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const mongoConnection = await connectMongo(process.env.MONGODB_URI ?? "");
const structureModel = createRoutineStructureModel(mongoConnection);
const createdRoutineIds: number[] = [];
const sessions: Record<string, string> = {};

let pendingId = 0;
let missingStructureId = 0;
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
        `Rutina por aceptar ${suffix}`,
        7,
        [1],
    );
    // La aceptación exige que la estructura exista en MongoDB.
    await structureModel.updateOne(
        { _id: pendingId },
        { $set: { version: 1, bloques: [] } },
        { upsert: true },
    );

    // Existe en PostgreSQL pero no en MongoDB: no debe poder aprobarse.
    missingStructureId = await createRoutine(
        `Rutina sin estructura ${suffix}`,
        7,
        [1],
    );

    alreadyAcceptedId = await createRoutine(
        `Rutina ya aceptada ${suffix}`,
        7,
        [1],
    );
    await prisma.validateRoutine.create({
        data: {
            idValdidator: 6,
            idRoutine: alreadyAcceptedId,
            approved: true,
            observations: "Validación aprobada de la suite",
        },
    });

    alreadyRejectedId = await createRoutine(
        `Rutina ya rechazada ${suffix}`,
        7,
        [1],
    );
    await prisma.validateRoutine.create({
        data: {
            idValdidator: 6,
            idRoutine: alreadyRejectedId,
            approved: false,
            observations: "Validación rechazada de la suite",
        },
    });

    const program = await prisma.trainingProgram.create({
        data: {
            name: `Programa sin permiso de validar ${suffix}`,
            objective: "Programa temporal para probar la aceptación",
            description: "Programa temporal creado por la suite de aceptación",
        },
    });
    noPermissionProgramId = program.idProgram;
    noPermissionRoutineId = await createRoutine(
        `Rutina sin permiso ${suffix}`,
        7,
        [noPermissionProgramId],
    );

    // Un programa permitido y otro sin permiso: la regla exige permiso en todos.
    partialPermissionRoutineId = await createRoutine(
        `Rutina con permiso parcial ${suffix}`,
        7,
        [1, noPermissionProgramId],
    );
});

after(async () => {
    if (createdRoutineIds.length > 0) {
        await structureModel.deleteMany({
            _id: { $in: createdRoutineIds },
        });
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
    await mongoConnection.close();
    if (noPermissionProgramId !== 0) {
        await prisma.trainingProgram.delete({
            where: { idProgram: noPermissionProgramId },
        });
    }
    await prisma.$disconnect();
});

function acceptPath(idRoutine: number): string {
    return `/api/validation/routines/${idRoutine}/accept`;
}

describe("POST /api/validation/routines/:id/accept", () => {
    test("sin sesión responde 401 AUTHENTICATION_REQUIRED", async () => {
        const response = await request("POST", acceptPath(pendingId));
        assertError(response, 401, "AUTHENTICATION_REQUIRED");
    });

    test("ADMIN no puede aceptar rutinas", async () => {
        const response = await request("POST", acceptPath(pendingId), {
            token: sessions.admin,
        });
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            "No tienes permiso de aceptar rutinas.",
        );
    });

    test("TRAINER no puede aceptar rutinas", async () => {
        const response = await request("POST", acceptPath(pendingId), {
            token: sessions.trainer7,
        });
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            "No tienes permiso de aceptar rutinas.",
        );
    });

    test("CLIENT no puede aceptar rutinas", async () => {
        const response = await request("POST", acceptPath(pendingId), {
            token: sessions.client9,
        });
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            "No tienes permiso de aceptar rutinas.",
        );
    });

    test("el HEAD_TRAINER necesita permiso de validar en todos los programas de la rutina", async () => {
        const response = await request(
            "POST",
            acceptPath(noPermissionRoutineId),
            { token: sessions.headTrainer },
        );
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            `No tienes permiso para validar la rutina ${noPermissionRoutineId}.`,
        );
    });

    test("no acepta una rutina si le falta permiso en alguno de sus programas", async () => {
        const response = await request(
            "POST",
            acceptPath(partialPermissionRoutineId),
            { token: sessions.headTrainer },
        );
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            `No tienes permiso para validar la rutina ${partialPermissionRoutineId}.`,
        );
    });

    test("no acepta una rutina sin estructura en MongoDB", async () => {
        const response = await request(
            "POST",
            acceptPath(missingStructureId),
            { token: sessions.headTrainer },
        );
        assertError(
            response,
            409,
            "ROUTINE_STRUCTURE_NOT_FOUND",
            `La rutina con id ${missingStructureId} no tiene estructura registrada y no puede aprobarse.`,
        );

        const validation = await prisma.validateRoutine.findUnique({
            where: { idRoutine: missingStructureId },
        });
        assert.equal(validation, null);
    });

    test("una rutina inexistente responde 404 ROUTINE_NOT_FOUND", async () => {
        const response = await request("POST", acceptPath(999999999), {
            token: sessions.headTrainer,
        });
        assertError(response, 404, "ROUTINE_NOT_FOUND");
    });

    test("rechaza un identificador no numérico", async () => {
        const response = await request(
            "POST",
            "/api/validation/routines/abc/accept",
            { token: sessions.headTrainer },
        );
        assertError(response, 400, "INVALID_DATA");
    });

    test("un HEAD_TRAINER con permiso acepta y devuelve los datos de la validación", async () => {
        const response = await request("POST", acceptPath(pendingId), {
            token: sessions.headTrainer,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.id, pendingId);
        assert.equal(typeof response.body.name, "string");
        assert.ok(!Number.isNaN(Date.parse(response.body.validationDate)));
        assert.deepEqual(response.body.validator, {
            id: 6,
            name: "Satoru Gojo",
        });

        const validation = await prisma.validateRoutine.findUnique({
            where: { idRoutine: pendingId },
        });
        assert.ok(validation);
        assert.equal(validation.idValdidator, 6);
        assert.equal(validation.approved, true);
    });

    test("no se puede aceptar una rutina ya aceptada", async () => {
        const response = await request("POST", acceptPath(alreadyAcceptedId), {
            token: sessions.headTrainer,
        });
        assertError(response, 409, "ROUTINE_ALREADY_ACCEPTED");
    });

    test("no se puede aceptar una rutina ya rechazada", async () => {
        const response = await request("POST", acceptPath(alreadyRejectedId), {
            token: sessions.headTrainer,
        });
        assertError(response, 409, "ROUTINE_ALREADY_REJECTED");
    });
});
