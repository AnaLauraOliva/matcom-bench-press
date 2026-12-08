/**
 * Pruebas de integración de sedes y de la infraestructura HTTP común.
 *
 * Requisitos: PostgreSQL con seed y backend en marcha.
 * Ejecutar: npm run test:locations
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertError, request } from "./support/api.js";

describe("API de sedes y servidor", () => {
    describe("GET /api/locations", () => {
        test("devuelve las sedes del seed sin autenticación", async () => {
            const response = await request("GET", "/api/locations");

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(Array.isArray(response.body.locations), true);
            assert.equal(response.body.locations.length, 2);
            assert.deepEqual(response.body.locations, [
                { idLocation: 1, name: "Sede Centro" },
                { idLocation: 2, name: "Sede Este" },
            ]);
        });

        test("cada sede solo expone id y nombre", async () => {
            const response = await request("GET", "/api/locations");

            assert.equal(response.status, 200, JSON.stringify(response.body));
            for (const location of response.body.locations) {
                assert.deepEqual(
                    Object.keys(location).sort(),
                    ["idLocation", "name"],
                );
            }
        });

        test("ignora un token inválido porque la ruta es pública", async () => {
            const response = await request("GET", "/api/locations", {
                token: "esto-no-es-un-token",
            });
            assert.equal(response.status, 200, JSON.stringify(response.body));
        });
    });

    describe("infraestructura HTTP", () => {
        test("expone el documento OpenAPI", async () => {
            const response = await request("GET", "/openapi.json");

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(typeof response.body.openapi, "string");
            assert.ok(response.body.paths["/api/auth/login"]?.post);
            assert.ok(response.body.paths["/api/auth/register"]?.post);
            assert.ok(response.body.paths["/api/locations"]?.get);
            assert.ok(response.body.paths["/api/users/{id}"]?.get);
            assert.ok(response.body.paths["/api/users/{id}"]?.delete);
            assert.ok(response.body.paths["/api/users/{id}/deactivate"]?.patch);
            assert.ok(response.body.paths["/api/exercises"]?.get);
            assert.ok(response.body.paths["/api/exercises"]?.post);
            assert.ok(response.body.paths["/api/exercises/{id}"]?.patch);
            assert.ok(response.body.paths["/api/exercises/{id}"]?.delete);
            assert.ok(response.body.paths["/api/muscle-groups"]?.get);
            assert.ok(response.body.paths["/api/routines"]?.get);
            assert.ok(response.body.paths["/api/routines/{id}"]?.get);
            assert.ok(response.body.paths["/api/routines/{id}/parameters"]?.get);
        });

        test("devuelve 404 ROUTE_NOT_FOUND para una ruta desconocida", async () => {
            const response = await request("GET", "/api/no-existe");
            assertError(response, 404, "ROUTE_NOT_FOUND");
        });
    });
});
