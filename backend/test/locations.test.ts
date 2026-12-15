/**
 * Pruebas de integración de sedes y de la infraestructura HTTP común.
 *
 * Requisitos: PostgreSQL con seed y backend en marcha.
 * Ejecutar: npm run test:locations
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

function locationName(label: string): string {
    return `Sede ${label} ${uniqueSuffix()}`;
}

async function createSede(
    name: string,
    address = "Calle de prueba",
): Promise<number> {
    const response = await request("POST", "/api/locations/manage", {
        token: sessions.admin,
        body: { name, address },
    });
    assert.equal(response.status, 201, JSON.stringify(response.body));
    return response.body.location.idLocation;
}

async function deleteSede(idLocation: number): Promise<void> {
    const response = await request("DELETE", `/api/locations/manage/${idLocation}`, {
        token: sessions.admin,
    });
    assert.equal(
        [204, 404].includes(response.status),
        true,
        JSON.stringify(response.body),
    );
}

before(async () => {
    sessions.admin = await login(
        SEED_USERS.admin.email,
        SEED_USERS.admin.password,
    );
    sessions.client = await login(
        SEED_USERS.client9.email,
        SEED_USERS.client9.password,
    );
});

describe("API de sedes y servidor", () => {
    describe("GET /api/locations", () => {
        test("devuelve las sedes del seed sin autenticación", async () => {
            const response = await request("GET", "/api/locations");

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(Array.isArray(response.body.locations), true);
            assert.equal(response.body.locations.length, 4);
            assert.deepEqual(response.body.locations, [
                { idLocation: 1, name: "Sede Centro" },
                { idLocation: 2, name: "Sede Este" },
                { idLocation: 4, name: "Sede Norte" },
                { idLocation: 3, name: "Sede Oeste" },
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

    describe("GET /api/locations/manage", () => {
        test("requiere autenticación", async () => {
            const response = await request("GET", "/api/locations/manage");
            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });

        test("un CLIENT puede listar porque canView lo permite", async () => {
            const response = await request("GET", "/api/locations/manage", {
                token: sessions.client,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(Array.isArray(response.body.items), true);
            assert.equal(typeof response.body.page, "number");
            assert.equal(typeof response.body.limit, "number");
            assert.equal(typeof response.body.total, "number");
            assert.equal(typeof response.body.totalPages, "number");

            for (const location of response.body.items) {
                assert.deepEqual(
                    Object.keys(location).sort(),
                    ["address", "clientsCount", "idLocation", "name"],
                );
                assert.equal(Number.isInteger(location.clientsCount), true);
                assert.ok(location.clientsCount >= 0);
            }
        });

        test("pagina y calcula total y totalPages", async () => {
            const response = await request(
                "GET",
                "/api/locations/manage?page=1&limit=1",
                { token: sessions.admin },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.items.length, 1);
            assert.equal(response.body.page, 1);
            assert.equal(response.body.limit, 1);
            assert.ok(response.body.total >= 2);
            assert.equal(response.body.totalPages, response.body.total);
        });

        test("filtra por nombre sin distinguir mayúsculas", async () => {
            const name = locationName("Búsqueda");
            const idLocation = await createSede(name);

            try {
                const response = await request(
                    "GET",
                    `/api/locations/manage?search=${encodeURIComponent(
                        name.toLowerCase(),
                    )}`,
                    { token: sessions.admin },
                );

                assert.equal(
                    response.status,
                    200,
                    JSON.stringify(response.body),
                );
                assert.equal(response.body.items.length, 1);
                assert.equal(response.body.items[0].idLocation, idLocation);
                assert.equal(response.body.items[0].name, name);
                assert.equal(response.body.items[0].clientsCount, 0);
            } finally {
                await deleteSede(idLocation);
            }
        });

        test("valida los parámetros de paginación", async () => {
            const response = await request(
                "GET",
                "/api/locations/manage?limit=101",
                { token: sessions.admin },
            );
            assertError(response, 400, "INVALID_DATA");
        });
    });

    describe("POST /api/locations/manage", () => {
        test("el admin crea una sede", async () => {
            const name = locationName("Nueva");
            const response = await request("POST", "/api/locations/manage", {
                token: sessions.admin,
                body: { name, address: "Calle 1, Vedado" },
            });

            assert.equal(response.status, 201, JSON.stringify(response.body));
            assert.equal(response.body.location.name, name);
            assert.equal(response.body.location.address, "Calle 1, Vedado");
            assert.equal(response.body.location.clientsCount, 0);
            assert.ok(response.body.location.idLocation > 0);

            await deleteSede(response.body.location.idLocation);
        });

        test("rechaza la petición sin token", async () => {
            const response = await request("POST", "/api/locations/manage", {
                body: { name: locationName("Anónima"), address: "Calle" },
            });
            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });

        test("un CLIENT no puede crear sedes", async () => {
            const response = await request("POST", "/api/locations/manage", {
                token: sessions.client,
                body: { name: locationName("Cliente"), address: "Calle" },
            });
            assertError(response, 403, "LOCATION_ACCESS_DENIED");
        });

        test("valida el cuerpo", async () => {
            const response = await request("POST", "/api/locations/manage", {
                token: sessions.admin,
                body: { name: "" },
            });
            assertError(response, 400, "INVALID_DATA");
        });

        test("rechaza nombres duplicados", async () => {
            const name = locationName("Duplicada");
            const idLocation = await createSede(name);

            try {
                const response = await request("POST", "/api/locations/manage", {
                    token: sessions.admin,
                    body: { name, address: "Otra dirección" },
                });
                assertError(response, 409, "LOCATION_ALREADY_EXISTS");
            } finally {
                await deleteSede(idLocation);
            }
        });
    });

    describe("PATCH /api/locations/manage/:id", () => {
        test("el admin actualiza parcialmente una sede", async () => {
            const name = locationName("Actualizar");
            const idLocation = await createSede(name, "Dirección original");

            try {
                const updatedName = `${name} actualizada`;
                const response = await request(
                    "PATCH",
                    `/api/locations/manage/${idLocation}`,
                    {
                        token: sessions.admin,
                        body: { name: updatedName },
                    },
                );

                assert.equal(
                    response.status,
                    200,
                    JSON.stringify(response.body),
                );
                assert.equal(response.body.location.name, updatedName);
                assert.equal(
                    response.body.location.address,
                    "Dirección original",
                );
            } finally {
                await deleteSede(idLocation);
            }
        });

        test("devuelve 404 si la sede no existe", async () => {
            const response = await request("PATCH", "/api/locations/manage/999999", {
                token: sessions.admin,
                body: { name: locationName("Fantasma") },
            });
            assertError(response, 404, "LOCATION_NOT_FOUND");
        });

        test("un CLIENT no puede actualizar", async () => {
            const idLocation = await createSede(locationName("Protegida"));

            try {
                const response = await request(
                    "PATCH",
                    `/api/locations/manage/${idLocation}`,
                    {
                        token: sessions.client,
                        body: { name: locationName("Intento") },
                    },
                );
                assertError(response, 403, "LOCATION_ACCESS_DENIED");
            } finally {
                await deleteSede(idLocation);
            }
        });

        test("rechaza un cuerpo vacío", async () => {
            const idLocation = await createSede(locationName("Vacío"));

            try {
                const response = await request(
                    "PATCH",
                    `/api/locations/manage/${idLocation}`,
                    {
                        token: sessions.admin,
                        body: {},
                    },
                );
                assertError(response, 400, "INVALID_DATA");
            } finally {
                await deleteSede(idLocation);
            }
        });

        test("rechaza un nombre duplicado", async () => {
            const nameA = locationName("A");
            const idA = await createSede(nameA);
            const idB = await createSede(locationName("B"));

            try {
                const response = await request(
                    "PATCH",
                    `/api/locations/manage/${idB}`,
                    {
                        token: sessions.admin,
                        body: { name: nameA },
                    },
                );
                assertError(response, 409, "LOCATION_ALREADY_EXISTS");
            } finally {
                await deleteSede(idA);
                await deleteSede(idB);
            }
        });
    });

    describe("DELETE /api/locations/manage/:id", () => {
        test("el admin elimina una sede sin clientes", async () => {
            const name = locationName("Eliminar");
            const idLocation = await createSede(name);

            const response = await request(
                "DELETE",
                `/api/locations/manage/${idLocation}`,
                { token: sessions.admin },
            );
            assert.equal(response.status, 204, JSON.stringify(response.body));

            const search = await request(
                "GET",
                `/api/locations/manage?search=${encodeURIComponent(name)}`,
                { token: sessions.admin },
            );
            assert.equal(search.status, 200, JSON.stringify(search.body));
            assert.equal(search.body.total, 0);
        });

        test("no elimina una sede con clientes", async () => {
            const response = await request("DELETE", "/api/locations/manage/1", {
                token: sessions.admin,
            });
            assertError(response, 409, "LOCATION_IN_USE");
        });

        test("devuelve 404 si la sede no existe", async () => {
            const response = await request("DELETE", "/api/locations/manage/999999", {
                token: sessions.admin,
            });
            assertError(response, 404, "LOCATION_NOT_FOUND");
        });

        test("un CLIENT no puede eliminar", async () => {
            const response = await request("DELETE", "/api/locations/manage/1", {
                token: sessions.client,
            });
            assertError(response, 403, "LOCATION_ACCESS_DENIED");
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
            assert.ok(response.body.paths["/api/locations/manage"]?.get);
            assert.ok(response.body.paths["/api/locations/manage"]?.post);
            assert.ok(response.body.paths["/api/locations/manage/{id}"]?.patch);
            assert.ok(response.body.paths["/api/locations/manage/{id}"]?.delete);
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
