/**
 * Pruebas de integración del listado de todos los usuarios (GET /api/users).
 *
 * Requisitos:
 *   - PostgreSQL con seed y backend en marcha.
 *
 * Ejecutar:
 *   npm run test:list-users
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { before, describe, test } from "node:test";
import { assertError, login, request, SEED_USERS } from "./support/api.js";

const sessions: Record<string, string> = {};

describe("GET /api/users", () => {
    before(async () => {
        sessions.admin = await login(SEED_USERS.admin.email, SEED_USERS.admin.password);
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

    test("el admin obtiene la lista paginada con el rol de cada usuario", async () => {
        const response = await request("GET", "/api/users?limit=100", {
            token: sessions.admin,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.page, 1);
        assert.equal(response.body.limit, 100);
        assert.ok(Array.isArray(response.body.items));
        assert.ok(response.body.total >= 4);
        assert.equal(
            response.body.totalPages,
            Math.ceil(response.body.total / response.body.limit),
        );

        const byId = new Map<number, any>(
            response.body.items.map((item: any) => [item.idUser, item]),
        );
        assert.equal(byId.get(1)?.role, "ADMIN");
        assert.equal(byId.get(6)?.role, "HEAD_TRAINER");
        assert.equal(byId.get(7)?.role, "TRAINER");
        assert.equal(byId.get(9)?.role, "CLIENT");

        for (const item of response.body.items) {
            assert.equal(typeof item.idUser, "number");
            assert.equal(typeof item.name, "string");
            assert.equal(typeof item.email, "string");
            assert.equal(typeof item.active, "boolean");
            assert.equal(typeof item.registerDate, "string");
            assert.equal(item.password, undefined);
        }
    });

    test("filtra por nombre, estado y rol", async () => {
        const byName = await request("GET", "/api/users?search=Diana", {
            token: sessions.admin,
        });
        assert.equal(byName.status, 200, JSON.stringify(byName.body));
        assert.ok(byName.body.items.length >= 1);
        assert.ok(
            byName.body.items.every((item: any) =>
                item.name.toLowerCase().includes("diana"),
            ),
        );

        const admins = await request("GET", "/api/users?role=ADMIN", {
            token: sessions.admin,
        });
        assert.equal(admins.status, 200, JSON.stringify(admins.body));
        assert.ok(admins.body.items.length >= 1);
        assert.ok(admins.body.items.every((item: any) => item.role === "ADMIN"));

        const inactive = await request("GET", "/api/users?active=false", {
            token: sessions.admin,
        });
        assert.equal(inactive.status, 200, JSON.stringify(inactive.body));
        assert.ok(inactive.body.items.every((item: any) => item.active === false));
    });

    test("pagina y ordena los resultados", async () => {
        const second = await request(
            "GET",
            "/api/users?sortBy=name&sortOrder=asc&page=2&limit=3",
            { token: sessions.admin },
        );
        assert.equal(second.status, 200, JSON.stringify(second.body));
        assert.equal(second.body.page, 2);
        assert.equal(second.body.limit, 3);
        assert.ok(second.body.items.length <= 3);

        const names = second.body.items.map((item: any) => item.name);
        const sorted = [...names].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
        assert.deepEqual(names, sorted);
    });

    test("solo ADMIN puede consultar la lista", async () => {
        for (const role of ["headTrainer", "trainer7", "client9"]) {
            const response = await request("GET", "/api/users", {
                token: sessions[role],
            });
            assertError(response, 403, "USER_ACCESS_DENIED");
        }
    });

    test("rechaza la petición sin token", async () => {
        const response = await request("GET", "/api/users");
        assertError(response, 401, "AUTHENTICATION_REQUIRED");
    });

    test("rechaza parámetros de consulta inválidos", async () => {
        const invalidRole = await request("GET", "/api/users?role=INVALID", {
            token: sessions.admin,
        });
        assertError(invalidRole, 400, "INVALID_DATA");

        const invalidPage = await request("GET", "/api/users?page=0", {
            token: sessions.admin,
        });
        assertError(invalidPage, 400, "INVALID_DATA");
    });
});
