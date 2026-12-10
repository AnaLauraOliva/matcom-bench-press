/**
 * Pruebas de integración del generador automático de rutinas (POST /api/routines).
 *
 * Requisitos:
 *   - PostgreSQL y MongoDB levantados y con los datos de ejemplo (`make db-seed` y `make mongo-seed`).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * Ejecutar:
 *   npm run test:generate-routine
 */

import assert from "node:assert/strict";
import { before, describe, test } from "node:test";
import {
    assertError,
    login,
    request,
    SEED_USERS,
    uniqueSuffix,
} from "./support/api.js";

const sessions: Record<string, string> = {};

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

        assert.equal(
            createResponse.status,
            201,
            JSON.stringify(createResponse.body),
        );
        const created = createResponse.body.routine;
        assert.equal(created.name, name);
        assert.equal(created.parameters.exercisesNumber, 6);
        assert.equal(created.hasStructure, true);
        assert.ok(Array.isArray(created.blocks) && created.blocks.length >= 2);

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
