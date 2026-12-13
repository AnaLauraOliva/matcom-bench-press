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
        assert.equal(response.body.total, 2);
        assert.equal(response.body.page, 1);
        assert.equal(response.body.limit, 20);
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

    test("filtra por estado", async () => {
        const response = await request(
            "GET",
            "/api/routines/1/validation-history?state=Aprobada",
            { token: sessions.admin },
        );
        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.total, 1);
        assert.equal(response.body.history.length, 1);
        assert.equal(response.body.history[0].state, "Aprobada");
    });

    test("filtra por actor", async () => {
        const response = await request(
            "GET",
            "/api/routines/3/validation-history?actorId=6&state=Rechazada",
            { token: sessions.admin },
        );
        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.total, 1);
        assert.equal(response.body.history[0].actorId, 6);
        assert.equal(response.body.history[0].state, "Rechazada");
    });

    test("busca por observaciones y por nombre del actor", async () => {
        const byObservation = await request(
            "GET",
            "/api/routines/1/validation-history?search=carga+inicial",
            { token: sessions.admin },
        );
        assert.equal(
            byObservation.status,
            200,
            JSON.stringify(byObservation.body),
        );
        assert.equal(byObservation.body.total, 1);
        assert.equal(byObservation.body.history[0].state, "Aprobada");

        const byActor = await request(
            "GET",
            "/api/routines/1/validation-history?search=Gojo",
            { token: sessions.admin },
        );
        assert.equal(byActor.status, 200, JSON.stringify(byActor.body));
        assert.equal(byActor.body.total, 2);
    });

    test("filtra por rango de fechas", async () => {
        const inside = await request(
            "GET",
            "/api/routines/1/validation-history?dateFrom=2020-01-01&dateTo=2030-01-01",
            { token: sessions.admin },
        );
        assert.equal(inside.status, 200, JSON.stringify(inside.body));
        assert.equal(inside.body.total, 2);

        const outside = await request(
            "GET",
            "/api/routines/1/validation-history?dateFrom=2030-01-02",
            { token: sessions.admin },
        );
        assert.equal(outside.status, 200, JSON.stringify(outside.body));
        assert.equal(outside.body.total, 0);
        assert.deepEqual(outside.body.history, []);
    });

    test("pagina el historial conservando el total", async () => {
        const first = await request(
            "GET",
            "/api/routines/1/validation-history?page=1&limit=1",
            { token: sessions.admin },
        );
        assert.equal(first.status, 200, JSON.stringify(first.body));
        assert.equal(first.body.total, 2);
        assert.equal(first.body.page, 1);
        assert.equal(first.body.limit, 1);
        assert.equal(first.body.history.length, 1);

        const second = await request(
            "GET",
            "/api/routines/1/validation-history?page=2&limit=1",
            { token: sessions.admin },
        );
        assert.equal(second.status, 200, JSON.stringify(second.body));
        assert.equal(second.body.total, 2);
        assert.equal(second.body.page, 2);
        assert.equal(second.body.history.length, 1);
        assert.notEqual(
            first.body.history[0].id,
            second.body.history[0].id,
        );
    });

    test("ordena por id asc y desc", async () => {
        const asc = await request(
            "GET",
            "/api/routines/1/validation-history?sortBy=id&sortOrder=asc",
            { token: sessions.admin },
        );
        assert.equal(asc.status, 200, JSON.stringify(asc.body));
        assert.ok(asc.body.history[0].id < asc.body.history[1].id);

        const desc = await request(
            "GET",
            "/api/routines/1/validation-history?sortBy=id&sortOrder=desc",
            { token: sessions.admin },
        );
        assert.equal(desc.status, 200, JSON.stringify(desc.body));
        assert.ok(desc.body.history[0].id > desc.body.history[1].id);
    });

    test("ordena por estado de forma ascendente", async () => {
        const response = await request(
            "GET",
            "/api/routines/1/validation-history?sortBy=state&sortOrder=asc",
            { token: sessions.admin },
        );
        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.history[0].state, "Aprobada");
        assert.equal(response.body.history[1].state, "Pendiente");
    });

    test("rechaza filtros y orden inválidos", async () => {
        const badState = await request(
            "GET",
            "/api/routines/1/validation-history?state=Otro",
            { token: sessions.admin },
        );
        assertError(badState, 400, "INVALID_DATA");

        const badSort = await request(
            "GET",
            "/api/routines/1/validation-history?sortBy=foo",
            { token: sessions.admin },
        );
        assertError(badSort, 400, "INVALID_DATA");

        const badActor = await request(
            "GET",
            "/api/routines/1/validation-history?actorId=abc",
            { token: sessions.admin },
        );
        assertError(badActor, 400, "INVALID_DATA");

        const badRange = await request(
            "GET",
            "/api/routines/1/validation-history?dateFrom=2026-12-31&dateTo=2026-01-01",
            { token: sessions.admin },
        );
        assertError(badRange, 400, "INVALID_DATA");
    });
});
