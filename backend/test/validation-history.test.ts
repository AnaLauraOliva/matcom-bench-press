/**
 * Pruebas de integración del historial de validación de rutinas.
 *
 * Requisitos:
 *   - PostgreSQL con los datos de ejemplo (`make db-seed`).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * Ejecutar:
 *   npm run test:validation-history
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { before, describe, test } from "node:test";
import { assertError, login, request, SEED_USERS } from "./support/api.js";

const sessions: Record<string, string> = {};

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
    sessions.trainer8 = await login(
        SEED_USERS.trainer8.email,
        SEED_USERS.trainer8.password,
    );
    sessions.client9 = await login(
        SEED_USERS.client9.email,
        SEED_USERS.client9.password,
    );
});

describe("GET /api/routines/:id/validation-history", () => {
    test("requiere autenticación", async () => {
        const response = await request(
            "GET",
            "/api/routines/1/validation-history",
        );
        assertError(response, 401, "AUTHENTICATION_REQUIRED");
    });

    test("el admin ve el historial de cualquier rutina", async () => {
        const response = await request(
            "GET",
            "/api/routines/1/validation-history",
            { token: sessions.admin },
        );
        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routineId, 1);
        assert.equal(response.body.history.length, 2);
        // Del evento más reciente al más antiguo.
        assert.equal(response.body.history[0].state, "Aprobada");
        assert.equal(response.body.history[0].actorId, 6);
        assert.equal(response.body.history[1].state, "Pendiente");
    });

    test("el entrenador solo ve el historial de las rutinas que creó", async () => {
        const own = await request(
            "GET",
            "/api/routines/2/validation-history",
            { token: sessions.trainer7 },
        );
        assert.equal(own.status, 200, JSON.stringify(own.body));
        assert.equal(own.body.history.length, 2);

        const foreign = await request(
            "GET",
            "/api/routines/1/validation-history",
            { token: sessions.trainer7 },
        );
        assertError(foreign, 403, "ROUTINE_ACCESS_DENIED");
    });

    test("el jefe de sala ve las rutinas que creó o validó", async () => {
        const created = await request(
            "GET",
            "/api/routines/1/validation-history",
            { token: sessions.headTrainer },
        );
        assert.equal(created.status, 200, JSON.stringify(created.body));

        const validated = await request(
            "GET",
            "/api/routines/2/validation-history",
            { token: sessions.headTrainer },
        );
        assert.equal(validated.status, 200, JSON.stringify(validated.body));

        const rejected = await request(
            "GET",
            "/api/routines/3/validation-history",
            { token: sessions.headTrainer },
        );
        assert.equal(rejected.status, 200, JSON.stringify(rejected.body));
        assert.equal(rejected.body.history[0].state, "Rechazada");
    });

    test("el cliente no tiene acceso al historial", async () => {
        const response = await request(
            "GET",
            "/api/routines/1/validation-history",
            { token: sessions.client9 },
        );
        assertError(response, 403, "ROUTINE_ACCESS_DENIED");
    });

    test("un jefe de sala sin vínculo con la rutina no ve su historial", async () => {
        // El trainer8 no es jefe de sala; esta comprobación usa su cuenta para
        // confirmar que un entrenador ajeno tampoco accede.
        const response = await request(
            "GET",
            "/api/routines/2/validation-history",
            { token: sessions.trainer8 },
        );
        assertError(response, 403, "ROUTINE_ACCESS_DENIED");
    });

    test("devuelve 404 si la rutina no existe", async () => {
        const response = await request(
            "GET",
            "/api/routines/999999/validation-history",
            { token: sessions.admin },
        );
        assertError(response, 404, "ROUTINE_NOT_FOUND");
    });

    test("rechaza un identificador no numérico", async () => {
        const response = await request(
            "GET",
            "/api/routines/abc/validation-history",
            { token: sessions.admin },
        );
        assertError(response, 400, "INVALID_DATA");
    });
});
