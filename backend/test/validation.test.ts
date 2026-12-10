/**
 * Pruebas de integración de la validación de rutinas.
 *
 * Requisitos:
 *   - PostgreSQL levantado y con los datos de ejemplo (`make db-seed`).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * La suite crea algunas rutinas temporales para comprobar el listado de
 * pendientes y las elimina al terminar.
 *
 * Ejecutar:
 *   npm run test:validation
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import { assertError, login, request, SEED_USERS } from "./support/api.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const createdRoutineIds: number[] = [];
const sessions: Record<string, string> = {};

let eligibleFirstId = 0;
let eligibleSecondId = 0;
let ineligibleId = 0;
let ineligibleProgramId = 0;
let partialEligibleId = 0;
let validatedId = 0;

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

async function createProgramWithoutValidationPermission(
    name: string,
): Promise<number> {
    const program = await prisma.trainingProgram.create({
        data: {
            name,
            objective: "Programa temporal para probar el listado de pendientes",
            description: "Programa temporal creado por la suite de validación",
        },
    });
    return program.idProgram;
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

    // Pertenece a los programas 1 y 2, donde el jefe de sala 6 puede validar.
    // Debe aparecer una sola vez, con el programa de menor id.
    eligibleFirstId = await createRoutine(
        `Rutina pendiente elegible A ${suffix}`,
        7,
        [1, 2],
    );

    // Segunda rutina pendiente elegible, para probar la paginación.
    eligibleSecondId = await createRoutine(
        `Rutina pendiente elegible B ${suffix}`,
        7,
        [1],
    );

    // Programa temporal sin permiso de validación para el jefe de sala 6.
    ineligibleProgramId = await createProgramWithoutValidationPermission(
        `Programa temporal no elegible ${suffix}`,
    );
    ineligibleId = await createRoutine(
        `Rutina pendiente no elegible ${suffix}`,
        7,
        [ineligibleProgramId],
    );

    // Tiene permiso en el programa 1 pero no en el temporal: la regla exige
    // permiso de validar en TODOS los programas de la rutina.
    partialEligibleId = await createRoutine(
        `Rutina pendiente con permiso parcial ${suffix}`,
        7,
        [1, ineligibleProgramId],
    );

    // Pendiente en apariencia, pero ya tiene una validación registrada.
    validatedId = await createRoutine(
        `Rutina ya validada ${suffix}`,
        7,
        [1],
    );
    await prisma.validateRoutine.create({
        data: {
            idValdidator: 6,
            idRoutine: validatedId,
            approved: true,
            observations: "Validación temporal de la suite",
        },
    });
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
    if (ineligibleProgramId !== 0) {
        await prisma.trainingProgram.delete({
            where: { idProgram: ineligibleProgramId },
        });
    }
    await prisma.$disconnect();
});

function routineIds(body: any): number[] {
    return body.routines.map((routine: any) => routine.id).sort((a: number, b: number) => a - b);
}

describe("GET /api/validation/routines", () => {
    test("sin sesión responde 401 AUTHENTICATION_REQUIRED", async () => {
        const response = await request("GET", "/api/validation/routines");
        assertError(response, 401, "AUTHENTICATION_REQUIRED");
    });

    test("ADMIN no puede consultar las pendientes", async () => {
        const response = await request("GET", "/api/validation/routines", {
            token: sessions.admin,
        });
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            "No tienes permiso de consultar las rutinas pendientes de validación.",
        );
    });

    test("TRAINER no puede consultar las pendientes", async () => {
        const response = await request("GET", "/api/validation/routines", {
            token: sessions.trainer7,
        });
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            "No tienes permiso de consultar las rutinas pendientes de validación.",
        );
    });

    test("CLIENT no puede consultar las pendientes", async () => {
        const response = await request("GET", "/api/validation/routines", {
            token: sessions.client9,
        });
        assertError(
            response,
            403,
            "VALIDATION_ACCESS_DENIED",
            "No tienes permiso de consultar las rutinas pendientes de validación.",
        );
    });

    test("el HEAD_TRAINER solo ve las pendientes de programas donde puede validar", async () => {
        const response = await request("GET", "/api/validation/routines", {
            token: sessions.headTrainer,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.deepEqual(
            routineIds(response.body),
            [eligibleFirstId, eligibleSecondId].sort((a, b) => a - b),
        );
        assert.ok(!routineIds(response.body).includes(ineligibleId));
        assert.ok(!routineIds(response.body).includes(validatedId));
    });

    test("no muestra una rutina si le falta permiso en alguno de sus programas", async () => {
        const response = await request("GET", "/api/validation/routines", {
            token: sessions.headTrainer,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.ok(
            !routineIds(response.body).includes(partialEligibleId),
            `La rutina ${partialEligibleId} no debería aparecer: el jefe de sala no puede validar en todos sus programas.`,
        );
    });

    test("devuelve id y nombre de la rutina, programa, creador y fecha", async () => {
        const response = await request("GET", "/api/validation/routines", {
            token: sessions.headTrainer,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        const routine = response.body.routines.find(
            (item: any) => item.id === eligibleFirstId,
        );
        assert.ok(routine, "La rutina pendiente elegible debe aparecer");

        assert.equal(typeof routine.name, "string");
        assert.deepEqual(routine.program, {
            id: 1,
            name: "Hipertrofia inicial",
        });
        assert.deepEqual(routine.creator, {
            id: 7,
            name: "Anthony Stark",
        });
        assert.equal(typeof routine.date, "string");
        assert.ok(!Number.isNaN(Date.parse(routine.date)));
    });

    test("no duplica la rutina cuando pertenece a varios programas elegibles", async () => {
        const response = await request("GET", "/api/validation/routines", {
            token: sessions.headTrainer,
        });

        const occurrences = response.body.routines.filter(
            (item: any) => item.id === eligibleFirstId,
        );
        assert.equal(occurrences.length, 1);
    });

    test("pagina los resultados y calcula totalPages", async () => {
        const firstPage = await request(
            "GET",
            "/api/validation/routines?page=1&limit=1",
            { token: sessions.headTrainer },
        );
        const secondPage = await request(
            "GET",
            "/api/validation/routines?page=2&limit=1",
            { token: sessions.headTrainer },
        );

        assert.equal(firstPage.status, 200, JSON.stringify(firstPage.body));
        assert.equal(secondPage.status, 200, JSON.stringify(secondPage.body));
        assert.equal(firstPage.body.total, 2);
        assert.equal(firstPage.body.totalPages, 2);
        assert.equal(firstPage.body.routines.length, 1);
        assert.equal(secondPage.body.routines.length, 1);

        const ids = [
            ...firstPage.body.routines.map((routine: any) => routine.id),
            ...secondPage.body.routines.map((routine: any) => routine.id),
        ].sort((a, b) => a - b);
        assert.deepEqual(ids, [eligibleFirstId, eligibleSecondId].sort((a, b) => a - b));
    });

    test("rechaza una paginación inválida", async () => {
        const response = await request(
            "GET",
            "/api/validation/routines?limit=0",
            { token: sessions.headTrainer },
        );
        assertError(response, 400, "INVALID_DATA");
    });
});
