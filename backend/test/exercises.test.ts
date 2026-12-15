/**
 * Pruebas de integración del banco de ejercicios y los grupos musculares.
 *
 * Requisitos: PostgreSQL con seed y backend en marcha.
 * Ejecutar: npm run test:exercises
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

function ids(items: readonly { id: number }[]): number[] {
    return items.map((item) => item.id).sort((a, b) => a - b);
}

function exerciseBody(name: string) {
    return {
        name,
        description: `Descripción de ${name}`,
        intensity: "ALTA",
        types: ["FUERZA", "CARDIO"],
        muscleGroupIds: [1, 2],
    };
}

async function createExercise(
    name: string = `Ejercicio Prueba ${uniqueSuffix()}`,
): Promise<number> {
    const response = await request("POST", "/api/exercises", {
        token: sessions.trainer7,
        body: exerciseBody(name),
    });
    assert.equal(response.status, 201, JSON.stringify(response.body));
    return response.body.exercise.id;
}

async function deleteExercise(exerciseId: number): Promise<void> {
    const response = await request("DELETE", `/api/exercises/${exerciseId}`, {
        token: sessions.trainer7,
    });
    assert.equal(response.status, 204, JSON.stringify(response.body));
}

describe("API de ejercicios", () => {
    before(async () => {
        sessions.admin = await login(
            SEED_USERS.admin.email,
            SEED_USERS.admin.password,
        );
        sessions.trainer7 = await login(
            SEED_USERS.trainer7.email,
            SEED_USERS.trainer7.password,
        );
        // El ejercicio 1 (Press de banca) lo creó el HEAD_TRAINER 6.
        sessions.headTrainer = await login(
            SEED_USERS.headTrainer.email,
            SEED_USERS.headTrainer.password,
        );
        sessions.client9 = await login(
            SEED_USERS.client9.email,
            SEED_USERS.client9.password,
        );
    });

    describe("GET /api/exercises", () => {
        test("el admin ve los 22 ejercicios del seed", async () => {
            const response = await request("GET", "/api/exercises", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.total, 22);
            assert.equal(response.body.page, 1);
            assert.equal(response.body.limit, 20);
            assert.equal(response.body.totalPages, 2);
            assert.equal(response.body.items.length, 20);
            // El listado se ordena por nombre: Trote continuo y Zancadas quedan
            // fuera de la primera página.
            assert.deepEqual(ids(response.body.items), [
                1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19,
                21, 22,
            ]);
        });

        test("los ejercicios incluyen tipo, grupo e intensidad", async () => {
            const response = await request("GET", "/api/exercises", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));

            const press = response.body.items.find(
                (item: any) => item.id === 1,
            );
            assert.ok(press);
            assert.equal(press.name, "Press de banca");
            assert.equal(press.creatorId, 6);
            assert.equal(press.intensity, "ALTA");
            assert.deepEqual(press.types, ["FUERZA"]);
            assert.deepEqual(
                [...press.muscleGroupIds].sort((a: number, b: number) => a - b),
                [1, 3, 5],
            );

            const caminata = response.body.items.find(
                (item: any) => item.id === 5,
            );
            assert.ok(caminata);
            assert.deepEqual(caminata.types, ["CARDIO"]);
            assert.deepEqual(
                [...caminata.muscleGroupIds].sort(
                    (a: number, b: number) => a - b,
                ),
                [6, 8, 10],
            );

            const estiramiento = response.body.items.find(
                (item: any) => item.id === 8,
            );
            assert.ok(estiramiento);
            assert.deepEqual(estiramiento.types, ["FLEXIBILIDAD"]);
        });

        test("un trainer puede consultar el banco", async () => {
            const response = await request("GET", "/api/exercises", {
                token: sessions.trainer7,
            });
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.total, 22);
        });

        test("un cliente puede consultar el banco", async () => {
            const response = await request("GET", "/api/exercises", {
                token: sessions.client9,
            });
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.total, 22);
        });

        test("filtra por grupo muscular", async () => {
            const response = await request(
                "GET",
                "/api/exercises?muscleGroupId=1",
                { token: sessions.admin },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(ids(response.body.items), [1, 9, 14]);
        });

        test("filtra por tipo de ejercicio", async () => {
            const cardio = await request("GET", "/api/exercises?type=CARDIO", {
                token: sessions.admin,
            });
            assert.equal(cardio.status, 200, JSON.stringify(cardio.body));
            assert.deepEqual(ids(cardio.body.items), [5, 6, 18, 19, 20]);

            const flexibilidad = await request(
                "GET",
                "/api/exercises?type=FLEXIBILIDAD",
                { token: sessions.admin },
            );
            assert.equal(
                flexibilidad.status,
                200,
                JSON.stringify(flexibilidad.body),
            );
            assert.deepEqual(ids(flexibilidad.body.items), [8, 9, 10, 21, 22]);

            const fuerza = await request("GET", "/api/exercises?type=FUERZA", {
                token: sessions.admin,
            });
            assert.equal(fuerza.status, 200, JSON.stringify(fuerza.body));
            assert.deepEqual(ids(fuerza.body.items), [
                1, 2, 3, 4, 7, 11, 12, 13, 14, 15, 16, 17,
            ]);
        });

        test("filtra por intensidad", async () => {
            const media = await request(
                "GET",
                "/api/exercises?intensity=MEDIA",
                { token: sessions.admin },
            );
            assert.equal(media.status, 200, JSON.stringify(media.body));
            assert.equal(media.body.total, 6);

            const alta = await request(
                "GET",
                "/api/exercises?intensity=ALTA",
                { token: sessions.admin },
            );
            assert.equal(alta.status, 200, JSON.stringify(alta.body));
            assert.equal(alta.body.total, 7);
        });

        test("busca por parte del nombre sin distinguir mayúsculas", async () => {
            const caminata = await request(
                "GET",
                "/api/exercises?search=Caminata",
                { token: sessions.admin },
            );
            assert.equal(
                caminata.status,
                200,
                JSON.stringify(caminata.body),
            );
            assert.deepEqual(ids(caminata.body.items), [5]);

            const plancha = await request(
                "GET",
                "/api/exercises?search=plancha",
                { token: sessions.admin },
            );
            assert.equal(plancha.status, 200, JSON.stringify(plancha.body));
            assert.deepEqual(ids(plancha.body.items), [7]);
        });

        test("devuelve una lista vacía si no hay coincidencias", async () => {
            const response = await request(
                "GET",
                "/api/exercises?search=no-existe-jamas",
                { token: sessions.admin },
            );
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.total, 0);
            assert.deepEqual(response.body.items, []);
        });

        test("pagina los resultados", async () => {
            const page1 = await request(
                "GET",
                "/api/exercises?page=1&limit=3",
                { token: sessions.admin },
            );
            assert.equal(page1.status, 200, JSON.stringify(page1.body));
            assert.equal(page1.body.items.length, 3);
            assert.equal(page1.body.total, 22);
            assert.equal(page1.body.totalPages, 8);
            assert.equal(page1.body.page, 1);
            assert.equal(page1.body.limit, 3);

            const page4 = await request(
                "GET",
                "/api/exercises?page=4&limit=3",
                { token: sessions.admin },
            );
            assert.equal(page4.status, 200, JSON.stringify(page4.body));
            assert.equal(page4.body.items.length, 3);
        });

        test("rechaza filtros y paginación inválidos", async () => {
            for (const query of [
                "page=0",
                "limit=0",
                "limit=101",
                "page=abc",
                "type=OTRO",
                "intensity=EXTREMA",
                "muscleGroupId=abc",
            ]) {
                const response = await request(
                    "GET",
                    `/api/exercises?${query}`,
                    { token: sessions.admin },
                );
                assertError(response, 400, "INVALID_DATA");
            }
        });

        test("rechaza la petición sin token", async () => {
            const response = await request("GET", "/api/exercises");
            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });

        test("rechaza un token inválido", async () => {
            const response = await request("GET", "/api/exercises", {
                token: "esto-no-es-un-token",
            });
            assertError(response, 401, "INVALID_TOKEN");
        });
    });

    describe("GET /api/muscle-groups", () => {
        test("devuelve los 10 grupos musculares", async () => {
            const response = await request("GET", "/api/muscle-groups", {
                token: sessions.trainer7,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.muscleGroups.length, 10);

            const pectorales = response.body.muscleGroups.find(
                (group: any) => group.name === "Pectorales",
            );
            assert.deepEqual(pectorales, { id: 1, name: "Pectorales" });

            const pantorrillas = response.body.muscleGroups.find(
                (group: any) => group.name === "Pantorrillas",
            );
            assert.deepEqual(pantorrillas, { id: 10, name: "Pantorrillas" });

            const names = response.body.muscleGroups.map(
                (group: any) => group.name,
            );
            assert.deepEqual(
                names,
                [...names].sort((a: string, b: string) =>
                    a.localeCompare(b, "es", { sensitivity: "base" }),
                ),
                "los grupos musculares no vienen ordenados alfabéticamente.",
            );
        });

        test("un cliente puede consultarlos", async () => {
            const response = await request("GET", "/api/muscle-groups", {
                token: sessions.client9,
            });
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.muscleGroups.length, 10);
        });

        test("rechaza la petición sin token", async () => {
            const response = await request("GET", "/api/muscle-groups");
            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });
    });

    describe("POST /api/exercises", () => {
        test("un trainer crea un ejercicio", async () => {
            const name = `Ejercicio Prueba ${uniqueSuffix()}`;
            const response = await request("POST", "/api/exercises", {
                token: sessions.trainer7,
                body: exerciseBody(name),
            });

            assert.equal(response.status, 201, JSON.stringify(response.body));
            const exercise = response.body.exercise;
            assert.equal(typeof exercise.id, "number");
            assert.equal(exercise.name, name);
            assert.equal(exercise.creatorId, 7);
            assert.equal(exercise.intensity, "ALTA");
            assert.deepEqual([...exercise.types].sort(), ["CARDIO", "FUERZA"]);
            assert.deepEqual(
                [...exercise.muscleGroupIds].sort(
                    (a: number, b: number) => a - b,
                ),
                [1, 2],
            );
            assert.ok(exercise.date);

            await deleteExercise(exercise.id);
        });

        test("rechaza un nombre ya existente sin distinguir mayúsculas", async () => {
            const response = await request("POST", "/api/exercises", {
                token: sessions.trainer7,
                body: exerciseBody("  PRESS DE BANCA  "),
            });
            assertError(response, 409, "EXERCISE_ALREADY_EXISTS");
        });

        test("rechaza una descripción ya existente", async () => {
            const response = await request("POST", "/api/exercises", {
                token: sessions.trainer7,
                body: {
                    ...exerciseBody(`Nombre Nuevo ${uniqueSuffix()}`),
                    description: "Empuje horizontal con barra en banco plano",
                },
            });
            assertError(response, 409, "EXERCISE_ALREADY_EXISTS");
        });

        test("un cliente no puede crear ejercicios", async () => {
            const response = await request("POST", "/api/exercises", {
                token: sessions.client9,
                body: exerciseBody(`Prohibido ${uniqueSuffix()}`),
            });
            assertError(response, 403, "EXERCISE_FORBIDDEN");
        });

        test("rechaza un grupo muscular inexistente", async () => {
            const response = await request("POST", "/api/exercises", {
                token: sessions.trainer7,
                body: {
                    ...exerciseBody(`Grupo Malo ${uniqueSuffix()}`),
                    muscleGroupIds: [999],
                },
            });
            assertError(response, 422, "MUSCLE_GROUP_NOT_FOUND");
        });

        test("rechaza cuerpos inválidos", async () => {
            const base = exerciseBody(`Invalido ${uniqueSuffix()}`);
            const invalidBodies = [
                { ...base, name: "A" },
                { ...base, types: [] },
                { ...base, intensity: "EXTREMA" },
                { ...base, muscleGroupIds: [] },
                { ...base, campoExtra: true },
                (() => {
                    const without: Record<string, unknown> = { ...base };
                    delete without.description;
                    return without;
                })(),
            ];

            for (const body of invalidBodies) {
                const response = await request("POST", "/api/exercises", {
                    token: sessions.trainer7,
                    body,
                });
                assertError(response, 400, "INVALID_DATA");
            }
        });

        test("rechaza la petición sin token", async () => {
            const response = await request("POST", "/api/exercises", {
                body: exerciseBody(`Sin Token ${uniqueSuffix()}`),
            });
            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });
    });

    describe("PATCH /api/exercises/:id", () => {
        test("actualiza solo los campos enviados", async () => {
            const exerciseId = await createExercise();

            const response = await request(
                "PATCH",
                `/api/exercises/${exerciseId}`,
                {
                    token: sessions.trainer7,
                    body: { intensity: "BAJA" },
                },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            const exercise = response.body.exercise;
            assert.equal(exercise.id, exerciseId);
            assert.equal(exercise.intensity, "BAJA");
            assert.equal(exercise.creatorId, 7);
            assert.deepEqual([...exercise.types].sort(), ["CARDIO", "FUERZA"]);
            assert.deepEqual(
                [...exercise.muscleGroupIds].sort(
                    (a: number, b: number) => a - b,
                ),
                [1, 2],
            );

            await deleteExercise(exerciseId);
        });

        test("permite conservar el propio nombre", async () => {
            const response = await request("PATCH", "/api/exercises/1", {
                token: sessions.headTrainer,
                body: { name: "Press de banca" },
            });
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.exercise.name, "Press de banca");
        });

        test("rechaza el nombre de otro ejercicio", async () => {
            const response = await request("PATCH", "/api/exercises/1", {
                token: sessions.headTrainer,
                body: { name: "Sentadilla" },
            });
            assertError(response, 409, "EXERCISE_ALREADY_EXISTS");
        });

        test("un trainer distinto al creador no puede editar ni borrar", async () => {
            const update = await request("PATCH", "/api/exercises/1", {
                token: sessions.trainer7,
                body: { intensity: "ALTA" },
            });
            assertError(update, 403, "EXERCISE_FORBIDDEN");

            const remove = await request("DELETE", "/api/exercises/1", {
                token: sessions.trainer7,
            });
            assertError(remove, 403, "EXERCISE_FORBIDDEN");
        });

        test("un cliente no puede editar ejercicios", async () => {
            const response = await request("PATCH", "/api/exercises/1", {
                token: sessions.client9,
                body: { intensity: "ALTA" },
            });
            assertError(response, 403, "EXERCISE_FORBIDDEN");
        });

        test("devuelve 404 si el ejercicio no existe", async () => {
            const response = await request("PATCH", "/api/exercises/999", {
                token: sessions.trainer7,
                body: { intensity: "ALTA" },
            });
            assertError(response, 404, "EXERCISE_NOT_FOUND");
        });

        test("rechaza un grupo muscular inexistente", async () => {
            const response = await request("PATCH", "/api/exercises/1", {
                token: sessions.headTrainer,
                body: { muscleGroupIds: [999] },
            });
            assertError(response, 422, "MUSCLE_GROUP_NOT_FOUND");
        });

        test("rechaza cuerpos inválidos", async () => {
            for (const body of [
                {},
                { intensity: "EXTREMA" },
                { name: "A" },
                { types: [] },
            ]) {
                const response = await request("PATCH", "/api/exercises/1", {
                    token: sessions.trainer7,
                    body,
                });
                assertError(response, 400, "INVALID_DATA");
            }
        });

        test("rechaza un id no numérico", async () => {
            const response = await request("PATCH", "/api/exercises/abc", {
                token: sessions.trainer7,
                body: { intensity: "ALTA" },
            });
            assertError(response, 400, "INVALID_DATA");
        });
    });

    describe("DELETE /api/exercises/:id", () => {
        test("no permite borrar un ejercicio usado por una rutina", async () => {
            const response = await request("DELETE", "/api/exercises/1", {
                token: sessions.headTrainer,
            });
            assertError(response, 409, "EXERCISE_IN_USE");
        });

        test("devuelve 404 si el ejercicio no existe", async () => {
            const response = await request("DELETE", "/api/exercises/999", {
                token: sessions.trainer7,
            });
            assertError(response, 404, "EXERCISE_NOT_FOUND");
        });

        test("un trainer borra un ejercicio sin uso", async () => {
            const name = `Para Borrar ${uniqueSuffix()}`;
            const exerciseId = await createExercise(name);

            const response = await request(
                "DELETE",
                `/api/exercises/${exerciseId}`,
                { token: sessions.trainer7 },
            );
            assert.equal(response.status, 204, JSON.stringify(response.body));
            assert.equal(response.body, undefined);

            const search = await request(
                "GET",
                `/api/exercises?search=${encodeURIComponent(name)}`,
                { token: sessions.admin },
            );
            assert.equal(search.status, 200, JSON.stringify(search.body));
            assert.equal(search.body.total, 0);

            const update = await request(
                "PATCH",
                `/api/exercises/${exerciseId}`,
                { token: sessions.trainer7, body: { intensity: "BAJA" } },
            );
            assertError(update, 404, "EXERCISE_NOT_FOUND");
        });

        test("un cliente no puede borrar ejercicios", async () => {
            const response = await request("DELETE", "/api/exercises/1", {
                token: sessions.client9,
            });
            assertError(response, 403, "EXERCISE_FORBIDDEN");
        });

        test("rechaza un id no numérico", async () => {
            const response = await request("DELETE", "/api/exercises/abc", {
                token: sessions.trainer7,
            });
            assertError(response, 400, "INVALID_DATA");
        });

        test("rechaza la petición sin token", async () => {
            const response = await request("DELETE", "/api/exercises/1");
            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });
    });
});
