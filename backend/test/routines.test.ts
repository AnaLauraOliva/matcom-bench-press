/**
 * Pruebas de integración de la recuperación de rutinas.
 *
 * Requisitos:
 *   - PostgreSQL y MongoDB levantados y con los datos de ejemplo
 *     (`make db-seed` y `make mongo-seed`; si la base tiene datos extra,
 *     usa `make reset` para partir del seed limpio).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * Ejecutar:
 *   npm run test:routines
 *
 * La URL del backend se puede cambiar con la variable API_URL.
 */

import assert from "node:assert/strict";
import { before, describe, test } from "node:test";

const BASE_URL = process.env.API_URL ?? "http://localhost:3000";

interface ApiResponse {
    readonly status: number;
    readonly body: any;
}

interface RequestOptions {
    readonly token?: string;
    readonly body?: unknown;
}

const sessions: Record<string, string> = {};

async function request(
    method: string,
    path: string,
    options: RequestOptions = {},
): Promise<ApiResponse> {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.token !== undefined) {
        headers.Authorization = `Bearer ${options.token}`;
    }

    let response: Response;
    try {
        response = await fetch(`${BASE_URL}${path}`, {
            method,
            headers,
            body:
                options.body === undefined
                    ? undefined
                    : JSON.stringify(options.body),
        });
    } catch (error) {
        throw new Error(
            `No se pudo conectar con ${BASE_URL}. ` +
                `¿Está el backend levantado? Ejecuta "make start" o "npm run dev" en backend. ` +
                `Causa: ${String(error)}`,
        );
    }

    const text = await response.text();
    let body: any = undefined;
    if (text.length > 0) {
        try {
            body = JSON.parse(text);
        } catch {
            body = text;
        }
    }

    return { status: response.status, body };
}

async function login(email: string, password: string): Promise<string> {
    const response = await request("POST", "/api/auth/login", {
        body: { email, password },
    });
    assert.equal(
        response.status,
        200,
        `No se pudo iniciar sesión con ${email}. ` +
            `¿Ejecutaste "make db-seed"? Respuesta: ${JSON.stringify(response.body)}`,
    );
    assert.equal(typeof response.body?.token, "string");
    return response.body.token;
}

function ids(routines: readonly { id: number }[]): number[] {
    return routines.map((routine) => routine.id).sort((a, b) => a - b);
}

function assertError(
    response: ApiResponse,
    status: number,
    code: string,
): void {
    assert.equal(
        response.status,
        status,
        `Se esperaba ${status} pero llegó ${response.status}: ${JSON.stringify(response.body)}`,
    );
    assert.equal(
        response.body?.error?.code,
        code,
        `Se esperaba el código ${code}: ${JSON.stringify(response.body)}`,
    );
}

describe("API de rutinas", () => {
before(async () => {
    sessions.admin = await login("diana.admin@gym.test", "Dimoon2!");
    sessions.headTrainer = await login(
        "satoru.trainer@gym.test",
        "WeWillRockYou2026!",
    );
    sessions.trainer7 = await login(
        "ironman.trainer@gym.test",
        "WeWillRockYou2026!",
    );
    sessions.trainer8 = await login(
        "escanor.trainer@gym.test",
        "WeWillRockYou2026!",
    );
    sessions.client9 = await login(
        "light.client@gym.test",
        "WeWillRockYou2026!",
    );
    sessions.client10 = await login(
        "derek.client@gym.test",
        "WeWillRockYou2026!",
    );
    sessions.client15 = await login(
        "carlos.rivas@gym.test",
        "WeWillRockYou2026!",
    );
    sessions.client19 = await login(
        "hector.salas@gym.test",
        "WeWillRockYou2026!",
    );
});

describe("GET /api/routines", () => {
    test("el admin ve las 9 rutinas del seed", async () => {
        const response = await request("GET", "/api/routines", {
            token: sessions.admin,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routines.length, 9);
        assert.deepEqual(ids(response.body.routines), [1, 2, 3, 4, 5, 6, 7, 8, 9]);

        const routine = response.body.routines.find(
            (item: any) => item.id === 1,
        );
        assert.ok(routine, "La rutina 1 debe aparecer en el listado");
        assert.equal(routine.idCreator, 6);
        assert.equal(routine.creatorName, "Satoru Gojo");
        assert.deepEqual(
            [...routine.programNames].sort(),
            ["Hipertrofia inicial", "Resistencia general"],
        );
        assert.equal(routine.assignedClientsCount, 1);
        assert.equal(routine.assignmentState, undefined);
        assert.equal(routine.active, undefined);
        assert.equal(routine.is_deleted, false);
        assert.equal(
            routine.blocks,
            undefined,
            "El listado no debe incluir los bloques de MongoDB",
        );
        assert.equal(typeof routine.parameters.strength, "number");
        assert.equal(typeof routine.parameters.exercisesNumber, "number");
    });

    test("el HEAD_TRAINER 6 ve las rutinas 1, 2 y 3 (programas 1, 2 y 3)", async () => {
        const response = await request("GET", "/api/routines", {
            token: sessions.headTrainer,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.deepEqual(ids(response.body.routines), [1, 2, 3]);
    });

    test("el trainer 7 ve las rutinas 1 y 2 (programa 2)", async () => {
        const response = await request("GET", "/api/routines", {
            token: sessions.trainer7,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.deepEqual(ids(response.body.routines), [1, 2]);
    });

    test("el trainer 8 ve solo la rutina 3 (programa 3)", async () => {
        const response = await request("GET", "/api/routines", {
            token: sessions.trainer8,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.deepEqual(ids(response.body.routines), [3]);
    });

    test("el cliente 9 ve solo su rutina asignada (1)", async () => {
        const response = await request("GET", "/api/routines", {
            token: sessions.client9,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.deepEqual(ids(response.body.routines), [1]);
        assert.equal(response.body.routines[0].assignmentState, "Activo");
        assert.equal(response.body.routines[0].active, true);
        assert.equal(response.body.routines[0].is_deleted, false);
    });

    test("el cliente 15 distingue la rutina activa de la inactiva", async () => {
        const response = await request("GET", "/api/routines", {
            token: sessions.client15,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.deepEqual(ids(response.body.routines), [4, 9]);

        const inactive = response.body.routines.find(
            (routine: any) => routine.id === 4,
        );
        const active = response.body.routines.find(
            (routine: any) => routine.id === 9,
        );
        assert.equal(inactive.assignmentState, "Inactivo");
        assert.equal(inactive.active, false);
        assert.equal(inactive.is_deleted, false);
        assert.equal(active.assignmentState, "Activo");
        assert.equal(active.active, true);
        assert.equal(active.is_deleted, false);
    });

    test("el cliente 19 ve su rutina completada como no activa", async () => {
        const response = await request("GET", "/api/routines", {
            token: sessions.client19,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.deepEqual(ids(response.body.routines), [4]);
        assert.equal(response.body.routines[0].assignmentState, "Completado");
        assert.equal(response.body.routines[0].active, false);
        assert.equal(response.body.routines[0].is_deleted, false);
    });

    test("el cliente 10 ve solo su rutina asignada (2)", async () => {
        const response = await request("GET", "/api/routines", {
            token: sessions.client10,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.deepEqual(ids(response.body.routines), [2]);
    });

    test("incluye metadatos de paginación", async () => {
        const response = await request("GET", "/api/routines", {
            token: sessions.admin,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.page, 1);
        assert.equal(response.body.limit, 20);
        assert.equal(response.body.total, 9);
        assert.equal(response.body.totalPages, 1);
    });

    test("page=2&limit=2 devuelve las rutinas 2 y 3 por fecha", async () => {
        const response = await request(
            "GET",
            "/api/routines?page=2&limit=2",
            { token: sessions.admin },
        );

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routines.length, 2);
        assert.deepEqual(ids(response.body.routines), [2, 3]);
        assert.equal(response.body.total, 9);
        assert.equal(response.body.page, 2);
        assert.equal(response.body.limit, 2);
        assert.equal(response.body.totalPages, 5);
    });

    test("pagina respetando el alcance del trainer 7", async () => {
        const response = await request(
            "GET",
            "/api/routines?page=2&limit=1",
            { token: sessions.trainer7 },
        );

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routines.length, 1);
        assert.equal(response.body.total, 2);
        assert.equal(response.body.totalPages, 2);
    });

    test("page=0 devuelve 400 INVALID_DATA", async () => {
        const response = await request("GET", "/api/routines?page=0", {
            token: sessions.admin,
        });
        assertError(response, 400, "INVALID_DATA");
    });

    test("limit=101 devuelve 400 INVALID_DATA", async () => {
        const response = await request("GET", "/api/routines?limit=101", {
            token: sessions.admin,
        });
        assertError(response, 400, "INVALID_DATA");
    });

    test("rechaza la petición sin token", async () => {
        const response = await request("GET", "/api/routines");
        assertError(response, 401, "AUTHENTICATION_REQUIRED");
    });

    test("rechaza un token inválido", async () => {
        const response = await request("GET", "/api/routines", {
            token: "esto-no-es-un-token",
        });
        assertError(response, 401, "INVALID_TOKEN");
    });
});

describe("GET /api/routines/:id", () => {
    test("devuelve el detalle sin bloques por defecto", async () => {
        const response = await request("GET", "/api/routines/1", {
            token: sessions.admin,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        const routine = response.body.routine;
        assert.equal(routine.id, 1);
        assert.equal(routine.name, "Fuerza cuerpo completo");
        assert.equal(routine.hasStructure, false);
        assert.equal(routine.blocks, null);
        assert.equal(routine.structureVersion, null);
        assert.equal(routine.parameters.strength, 1);
        assert.equal(routine.parameters.cardio, 0);
        assert.equal(routine.parameters.flexibility, 0);
        assert.equal(routine.parameters.exercisesNumber, 5);
    });

    test("blocks=false no consulta la estructura de MongoDB", async () => {
        const response = await request("GET", "/api/routines/1?blocks=false", {
            token: sessions.admin,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routine.hasStructure, false);
        assert.equal(response.body.routine.blocks, null);
    });

    test("blocks=true incluye la estructura de la rutina 1", async () => {
        const response = await request("GET", "/api/routines/1?blocks=true", {
            token: sessions.admin,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        const routine = response.body.routine;
        assert.equal(routine.hasStructure, true);
        assert.ok(Array.isArray(routine.blocks));
        assert.ok(routine.blocks.length > 0);
        assert.equal(typeof routine.structureVersion, "number");

        const firstBlock = routine.blocks[0];
        assert.equal(typeof firstBlock.type, "string");
        assert.equal(typeof firstBlock.order, "number");
        assert.ok(Array.isArray(firstBlock.exercises));
        assert.ok(Array.isArray(firstBlock.blocks));
        if (firstBlock.exercises.length > 0) {
            const firstExercise = firstBlock.exercises[0];
            assert.equal(typeof firstExercise.exerciseId, "number");
            assert.equal(firstExercise.exerciseName, "Plancha Abdominal");
            // La intensidad ya no vive en MongoDB: se resuelve desde el
            // ejercicio en PostgreSQL (MEDIA) y se mapea al nivel de dominio.
            assert.equal(firstExercise.intensity, "Medio");
        }
    });

    test("un cliente asignado también puede pedir los bloques", async () => {
        const response = await request("GET", "/api/routines/1?blocks=true", {
            token: sessions.client9,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routine.hasStructure, true);
        assert.ok(routineHasBlocks(response.body.routine.blocks));
    });

    test("rechaza un valor inválido de blocks", async () => {
        const response = await request("GET", "/api/routines/1?blocks=yes", {
            token: sessions.admin,
        });
        assertError(response, 400, "INVALID_DATA");
    });

    test("el HEAD_TRAINER 6 puede ver la rutina 1", async () => {
        const response = await request("GET", "/api/routines/1", {
            token: sessions.headTrainer,
        });
        assert.equal(response.status, 200, JSON.stringify(response.body));
    });

    test("el trainer 7 puede ver la rutina 1 (programa 2)", async () => {
        const response = await request("GET", "/api/routines/1", {
            token: sessions.trainer7,
        });
        assert.equal(response.status, 200, JSON.stringify(response.body));
    });

    test("el trainer 7 no puede ver la rutina 3", async () => {
        const response = await request("GET", "/api/routines/3", {
            token: sessions.trainer7,
        });
        assertError(response, 403, "ROUTINE_ACCESS_DENIED");
    });

    test("el trainer 8 puede ver la rutina 3", async () => {
        const response = await request("GET", "/api/routines/3", {
            token: sessions.trainer8,
        });
        assert.equal(response.status, 200, JSON.stringify(response.body));
    });

    test("el trainer 8 no puede ver la rutina 1", async () => {
        const response = await request("GET", "/api/routines/1", {
            token: sessions.trainer8,
        });
        assertError(response, 403, "ROUTINE_ACCESS_DENIED");
    });

    test("el cliente 9 puede ver la rutina 1", async () => {
        const response = await request("GET", "/api/routines/1", {
            token: sessions.client9,
        });
        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routine.assignmentState, "Activo");
        assert.equal(response.body.routine.active, true);
        assert.equal(response.body.routine.is_deleted, false);
    });

    test("el detalle de una rutina inactiva para el cliente lo indica", async () => {
        const response = await request("GET", "/api/routines/4", {
            token: sessions.client15,
        });
        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routine.assignmentState, "Inactivo");
        assert.equal(response.body.routine.active, false);
        assert.equal(response.body.routine.is_deleted, false);
    });

    test("el detalle de una rutina para un entrenador no incluye estado de asignación", async () => {
        const response = await request("GET", "/api/routines/1", {
            token: sessions.trainer7,
        });
        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(response.body.routine.assignmentState, undefined);
        assert.equal(response.body.routine.active, undefined);
        assert.equal(response.body.routine.is_deleted, false);
    });

    test("el cliente 10 no puede ver la rutina 1", async () => {
        const response = await request("GET", "/api/routines/1", {
            token: sessions.client10,
        });
        assertError(response, 403, "ROUTINE_ACCESS_DENIED");
    });

    test("devuelve 404 si la rutina no existe", async () => {
        const response = await request("GET", "/api/routines/999", {
            token: sessions.admin,
        });
        assertError(response, 404, "ROUTINE_NOT_FOUND");
    });

    test("rechaza un id no numérico", async () => {
        const response = await request("GET", "/api/routines/abc", {
            token: sessions.admin,
        });
        assertError(response, 400, "INVALID_DATA");
    });
});

describe("GET /api/routines/:id/parameters", () => {
    test("devuelve los parámetros de generación", async () => {
        const response = await request("GET", "/api/routines/1/parameters", {
            token: sessions.admin,
        });

        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.deepEqual(response.body.parameters, {
            exercisesNumber: 5,
            strength: 1,
            cardio: 0,
            flexibility: 0,
        });
    });

    test("el trainer 7 puede consultar los parámetros de la rutina 1", async () => {
        const response = await request("GET", "/api/routines/1/parameters", {
            token: sessions.trainer7,
        });
        assert.equal(response.status, 200, JSON.stringify(response.body));
    });

    test("el cliente 9 puede consultar los parámetros de su rutina", async () => {
        const response = await request("GET", "/api/routines/1/parameters", {
            token: sessions.client9,
        });
        assert.equal(response.status, 200, JSON.stringify(response.body));
    });

    test("el cliente 10 no puede consultar los parámetros de la rutina 1", async () => {
        const response = await request("GET", "/api/routines/1/parameters", {
            token: sessions.client10,
        });
        assertError(response, 403, "ROUTINE_ACCESS_DENIED");
    });

    test("el trainer 8 no puede consultar los parámetros de la rutina 1", async () => {
        const response = await request("GET", "/api/routines/1/parameters", {
            token: sessions.trainer8,
        });
        assertError(response, 403, "ROUTINE_ACCESS_DENIED");
    });

    test("devuelve 404 si la rutina no existe", async () => {
        const response = await request("GET", "/api/routines/999/parameters", {
            token: sessions.admin,
        });
        assertError(response, 404, "ROUTINE_NOT_FOUND");
    });
});

describe("rendimiento", () => {
    test("el detalle con bloques responde en menos de 2 segundos", async () => {
        // Calentamiento para no medir la primera conexión ni la carga inicial.
        await request("GET", "/api/routines/1?blocks=true", {
            token: sessions.admin,
        });

        const durations: number[] = [];
        for (let attempt = 0; attempt < 3; attempt += 1) {
            const startedAt = performance.now();
            const response = await request("GET", "/api/routines/1?blocks=true", {
                token: sessions.admin,
            });
            durations.push(performance.now() - startedAt);
            assert.equal(response.status, 200, JSON.stringify(response.body));
        }

        const worst = Math.max(...durations);
        assert.ok(
            worst < 2000,
            `La consulta con bloques tardó ${worst.toFixed(0)} ms; ` +
                "el presupuesto es de 2000 ms.",
        );
    });
});
});

function routineHasBlocks(blocks: unknown): boolean {
    return Array.isArray(blocks) && blocks.length > 0;
}
