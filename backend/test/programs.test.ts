/**
 * Pruebas de integración de la consulta de rutinas por programa.
 *
 * Requisitos:
 *   - PostgreSQL levantado y con los datos de ejemplo (`make db-seed`;
 *     si la base tiene datos extra, usa `make reset` para partir del seed
 *     limpio).
 *   - MongoDB no es necesario para esta API.
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * Ejecutar:
 *   npm run test:programs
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

/**
 * El contrato del plan llama `id` al identificador del programa, pero el
 * modelo actual lo expone como `programId`. Se aceptan ambos nombres mientras
 * el contrato termina de consolidarse.
 */
function idOfProgram(program: any): number {
    return program.programId ?? program.id;
}

function programIds(programs: readonly any[]): number[] {
    return programs.map(idOfProgram).sort((a, b) => a - b);
}

function routineIds(routines: readonly { id: number }[]): number[] {
    return routines.map((routine) => routine.id).sort((a, b) => a - b);
}

/**
 * El plan documenta `idValidator`; el modelo actual usa `validatorId`.
 */
function validatorIdOf(validation: any): number | null {
    return validation.validatorId ?? validation.idValidator ?? null;
}

function findProgram(response: ApiResponse, programId: number): any {
    const program = response.body.programs.find(
        (item: any) => idOfProgram(item) === programId,
    );
    assert.ok(program, `El programa ${programId} debe aparecer en el listado`);
    return program;
}

function findRoutine(response: ApiResponse, routineId: number): any {
    const routine = response.body.routines.find(
        (item: any) => item.id === routineId,
    );
    assert.ok(routine, `La rutina ${routineId} debe aparecer en el listado`);
    return routine;
}

describe("API de rutinas por programa", () => {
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
    });

    describe("GET /api/programs", () => {
        test("el admin ve los 5 programas del seed", async () => {
            const response = await request("GET", "/api/programs", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [1, 2, 3, 4, 5]);
        });

        test("el admin ve todos los programas pero no atiende ninguno", async () => {
            const response = await request("GET", "/api/programs", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [1, 2, 3, 4, 5]);
            for (const program of response.body.programs) {
                assert.equal(program.attends, false);
            }
        });

        test("el HEAD_TRAINER 6 ve los 5 programas", async () => {
            const response = await request("GET", "/api/programs", {
                token: sessions.headTrainer,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [1, 2, 3, 4, 5]);
        });

        test("el HEAD_TRAINER 6 atiende los programas 1, 2 y 3", async () => {
            const response = await request("GET", "/api/programs", {
                token: sessions.headTrainer,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));

            for (const programId of [1, 2, 3]) {
                const program = findProgram(response, programId);
                assert.equal(program.attends, true);
            }
        });

        test("el trainer 7 ve todos los programas pero solo atiende el 2", async () => {
            const response = await request("GET", "/api/programs", {
                token: sessions.trainer7,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [1, 2, 3, 4, 5]);

            for (const programId of [1, 2, 3]) {
                const program = findProgram(response, programId);
                assert.equal(
                    program.attends,
                    programId === 2,
                    `atiende del programa ${programId}`,
                );
            }
        });

        test("el trainer 8 ve todos los programas pero solo atiende el 3", async () => {
            const response = await request("GET", "/api/programs", {
                token: sessions.trainer8,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [1, 2, 3, 4, 5]);

            for (const programId of [1, 2, 3]) {
                const program = findProgram(response, programId);
                assert.equal(
                    program.attends,
                    programId === 3,
                    `atiende del programa ${programId}`,
                );
            }
        });

        test("el cliente 9 ve los 5 programas pero no atiende ninguno", async () => {
            const response = await request("GET", "/api/programs", {
                token: sessions.client9,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [1, 2, 3, 4, 5]);
            for (const program of response.body.programs) {
                assert.equal(program.attends, false);
            }
        });

        test("rechaza la petición sin token", async () => {
            const response = await request("GET", "/api/programs");
            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });

        test("rechaza un token inválido", async () => {
            const response = await request("GET", "/api/programs", {
                token: "esto-no-es-un-token",
            });
            assertError(response, 401, "INVALID_TOKEN");
        });

        test("search=Hipertrofia devuelve solo el programa 1", async () => {
            const response = await request(
                "GET",
                "/api/programs?search=Hipertrofia",
                { token: sessions.admin },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [1]);
        });

        test("search no distingue mayúsculas", async () => {
            const response = await request(
                "GET",
                "/api/programs?search=resistencia",
                { token: sessions.admin },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [2]);
        });

        test("active=false devuelve el programa 5", async () => {
            const response = await request("GET", "/api/programs?active=false", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [5]);
        });

        test("canGenerate=true con trainer 7 devuelve el programa 2", async () => {
            const response = await request(
                "GET",
                "/api/programs?canGenerate=true",
                { token: sessions.trainer7 },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [2]);
        });

        test("canValidate=true con trainer 7 devuelve lista vacía", async () => {
            const response = await request(
                "GET",
                "/api/programs?canValidate=true",
                { token: sessions.trainer7 },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(response.body.programs, []);
        });

        test("canValidate=true con HEAD_TRAINER 6 devuelve 1, 2 y 3", async () => {
            const response = await request(
                "GET",
                "/api/programs?canValidate=true",
                { token: sessions.headTrainer },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [1, 2, 3]);
        });

        test("canGenerate=true con admin devuelve lista vacía", async () => {
            const response = await request(
                "GET",
                "/api/programs?canGenerate=true",
                { token: sessions.admin },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(response.body.programs, []);
        });

        test("canValidate=true con admin devuelve lista vacía", async () => {
            const response = await request(
                "GET",
                "/api/programs?canValidate=true",
                { token: sessions.admin },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(response.body.programs, []);
        });

        test("canGenerate=false con admin devuelve los 5 programas", async () => {
            const response = await request(
                "GET",
                "/api/programs?canGenerate=false",
                { token: sessions.admin },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [1, 2, 3, 4, 5]);
        });

        test("canValidate=false con admin devuelve los 5 programas", async () => {
            const response = await request(
                "GET",
                "/api/programs?canValidate=false",
                { token: sessions.admin },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [1, 2, 3, 4, 5]);
        });

        test("incluye routineCount y enrolledClientsCount correctos", async () => {
            const response = await request("GET", "/api/programs", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));

            const expectations: Record<number, [number, number]> = {
                1: [1, 3],
                2: [2, 3],
                3: [1, 2],
                4: [4, 4],
                5: [2, 2],
            };

            for (const [programIdText, [routines, clients]] of Object.entries(
                expectations,
            )) {
                const program = findProgram(response, Number(programIdText));
                assert.equal(
                    program.routineCount,
                    routines,
                    `routineCount del programa ${programIdText}`,
                );
                assert.equal(
                    program.enrolledClientsCount,
                    clients,
                    `enrolledClientsCount del programa ${programIdText}`,
                );
            }
        });

        test("cada programa incluye los campos del contrato", async () => {
            const response = await request("GET", "/api/programs", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));

            const program = findProgram(response, 1);
            assert.equal(program.name, "Hipertrofia inicial");
            assert.equal(
                program.objective,
                "Aumentar fuerza y masa muscular con progresión gradual",
            );
            assert.equal(typeof program.description, "string");
            assert.equal(program.description.length > 0, true);
            assert.equal(program.active, true);
            assert.equal(typeof program.routineCount, "number");
            assert.equal(typeof program.enrolledClientsCount, "number");
            assert.equal(program.attends, false);
            assert.equal(program.permissions, undefined);
        });

        test("incluye metadatos de paginación", async () => {
            const response = await request("GET", "/api/programs", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.page, 1);
            assert.equal(response.body.limit, 20);
            assert.equal(response.body.total, 5);
            assert.equal(response.body.totalPages, 1);
        });

        test("page=2&limit=2 devuelve los programas 2 y 3", async () => {
            const response = await request(
                "GET",
                "/api/programs?page=2&limit=2",
                { token: sessions.admin },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(programIds(response.body.programs), [2, 3]);
            assert.equal(response.body.total, 5);
            assert.equal(response.body.page, 2);
            assert.equal(response.body.limit, 2);
            assert.equal(response.body.totalPages, 3);
        });

        test("una página fuera de rango devuelve lista vacía", async () => {
            const response = await request(
                "GET",
                "/api/programs?page=99&limit=2",
                { token: sessions.admin },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(response.body.programs, []);
            assert.equal(response.body.total, 5);
            assert.equal(response.body.totalPages, 3);
        });

        test("page=0 devuelve 400 INVALID_DATA", async () => {
            const response = await request("GET", "/api/programs?page=0", {
                token: sessions.admin,
            });

            assertError(response, 400, "INVALID_DATA");
        });

        test("limit=101 devuelve 400 INVALID_DATA", async () => {
            const response = await request("GET", "/api/programs?limit=101", {
                token: sessions.admin,
            });

            assertError(response, 400, "INVALID_DATA");
        });
    });

    describe("GET /api/programs/:id/routines", () => {
        test("el admin ve las rutinas 1 y 2 del programa 2", async () => {
            const response = await request("GET", "/api/programs/2/routines", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.ok(response.body.program, "La respuesta incluye el programa");
            assert.equal(idOfProgram(response.body.program), 2);
            assert.deepEqual(routineIds(response.body.routines), [1, 2]);
        });

        test("incluye metadatos de paginación", async () => {
            const response = await request("GET", "/api/programs/2/routines", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.page, 1);
            assert.equal(response.body.limit, 20);
            assert.equal(response.body.total, 2);
            assert.equal(response.body.totalPages, 1);
        });

        test("page=2&limit=1 devuelve la rutina 1", async () => {
            const response = await request(
                "GET",
                "/api/programs/2/routines?page=2&limit=1",
                { token: sessions.admin },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1]);
            assert.equal(response.body.total, 2);
            assert.equal(response.body.page, 2);
            assert.equal(response.body.limit, 1);
            assert.equal(response.body.totalPages, 2);
        });

        test("pagina correctamente con sortBy=validationDate", async () => {
            const firstPage = await request(
                "GET",
                "/api/programs/2/routines?sortBy=validationDate&sortOrder=asc&page=1&limit=1",
                { token: sessions.admin },
            );
            const secondPage = await request(
                "GET",
                "/api/programs/2/routines?sortBy=validationDate&sortOrder=asc&page=2&limit=1",
                { token: sessions.admin },
            );

            assert.equal(
                firstPage.status,
                200,
                JSON.stringify(firstPage.body),
            );
            assert.equal(
                secondPage.status,
                200,
                JSON.stringify(secondPage.body),
            );
            assert.equal(firstPage.body.total, 2);
            assert.equal(firstPage.body.totalPages, 2);
            assert.equal(firstPage.body.routines.length, 1);
            assert.equal(secondPage.body.routines.length, 1);
            assert.deepEqual(
                routineIds([
                    ...firstPage.body.routines,
                    ...secondPage.body.routines,
                ]),
                [1, 2],
            );
        });

        test("limit=0 devuelve 400 INVALID_DATA", async () => {
            const response = await request(
                "GET",
                "/api/programs/2/routines?limit=0",
                { token: sessions.admin },
            );

            assertError(response, 400, "INVALID_DATA");
        });

        test("el HEAD_TRAINER 6 ve las rutinas 1 y 2 del programa 2", async () => {
            const response = await request("GET", "/api/programs/2/routines", {
                token: sessions.headTrainer,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1, 2]);
        });

        test("el trainer 7 ve las rutinas 1 y 2 del programa 2", async () => {
            const response = await request("GET", "/api/programs/2/routines", {
                token: sessions.trainer7,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1, 2]);
        });

        test("el trainer 8 recibe 403 PROGRAM_ACCESS_DENIED", async () => {
            const response = await request("GET", "/api/programs/2/routines", {
                token: sessions.trainer8,
            });

            assertError(response, 403, "PROGRAM_ACCESS_DENIED");
        });

        test("el cliente 9 ve por defecto solo sus rutinas asignadas del programa 2", async () => {
            const response = await request("GET", "/api/programs/2/routines", {
                token: sessions.client9,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1]);
        });

        test("el cliente 9 con assignment=all ve todas las rutinas del programa 2", async () => {
            const response = await request(
                "GET",
                "/api/programs/2/routines?assignment=all",
                { token: sessions.client9 },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1, 2]);
        });

        test("el cliente 9 con assignment=not_assigned ve solo la rutina 2", async () => {
            const response = await request(
                "GET",
                "/api/programs/2/routines?assignment=not_assigned",
                { token: sessions.client9 },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [2]);
        });

        test("el cliente no puede consultar las rutinas asignadas a otro cliente", async () => {
            const response = await request(
                "GET",
                "/api/programs/2/routines?assignedClientId=10",
                { token: sessions.client9 },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1]);
        });

        test("el programa 999 devuelve 404 PROGRAM_NOT_FOUND con admin", async () => {
            const response = await request("GET", "/api/programs/999/routines", {
                token: sessions.admin,
            });

            assertError(response, 404, "PROGRAM_NOT_FOUND");
        });

        test("un id no numérico devuelve 400 INVALID_DATA", async () => {
            const response = await request("GET", "/api/programs/abc/routines", {
                token: sessions.admin,
            });

            assertError(response, 400, "INVALID_DATA");
        });

        test("rechaza la petición sin token", async () => {
            const response = await request("GET", "/api/programs/2/routines");
            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });

        test("rechaza un token inválido", async () => {
            const response = await request("GET", "/api/programs/2/routines", {
                token: "esto-no-es-un-token",
            });
            assertError(response, 401, "INVALID_TOKEN");
        });

        test("la rutina 1 incluye creador y validación", async () => {
            const response = await request("GET", "/api/programs/2/routines", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));

            const routine = findRoutine(response, 1);
            assert.equal(routine.idCreator, 6);
            assert.equal(routine.creatorName, "Satoru Gojo");
            assert.equal(routine.creatorSpecialty, "Fuerza e hipertrofia");
            assert.equal(routine.validation.status, "Aprobada");
            assert.equal(validatorIdOf(routine.validation), 6);
            assert.equal(routine.validation.validatorName, "Satoru Gojo");
            assert.equal(
                routine.validation.observations,
                "Rutina revisada; carga inicial adecuada",
            );
            assert.ok(routine.validation.date);
            assert.equal(
                routine.blocks,
                undefined,
                "La respuesta no debe incluir los bloques de MongoDB",
            );
        });

        test("la rutina 2 incluye creador y validación", async () => {
            const response = await request("GET", "/api/programs/2/routines", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));

            const routine = findRoutine(response, 2);
            assert.equal(routine.idCreator, 7);
            assert.equal(routine.creatorName, "Anthony Stark");
            assert.equal(routine.creatorSpecialty, "Acondicionamiento físico");
            assert.equal(routine.validation.status, "Aprobada");
            assert.equal(validatorIdOf(routine.validation), 6);
            assert.equal(
                routine.validation.observations,
                "Distribución equilibrada de actividades",
            );
        });

        test("el programa 3 devuelve la rutina 3 rechazada", async () => {
            const response = await request("GET", "/api/programs/3/routines", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [3]);

            const routine = findRoutine(response, 3);
            assert.equal(routine.idCreator, 8);
            assert.equal(routine.creatorSpecialty, "Movilidad y flexibilidad");
            assert.equal(routine.validation.status, "Rechazada");
            assert.equal(
                routine.validation.observations,
                "Ajustar selección de ejercicios y volver a presentar",
            );
        });

        test("la respuesta no incluye los bloques de la rutina", async () => {
            const response = await request("GET", "/api/programs/2/routines", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            for (const routine of response.body.routines) {
                assert.equal(routine.blocks, undefined);
            }
        });
    });

    describe("filtros de GET /api/programs/:id/routines", () => {
        async function filtered(
            query: string,
            token?: string,
        ): Promise<ApiResponse> {
            return request("GET", `/api/programs/2/routines?${query}`, {
                token: token ?? sessions.admin,
            });
        }

        test("search=Resistencia devuelve solo la rutina 2", async () => {
            const response = await filtered("search=Resistencia");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [2]);
        });

        test("creatorId=7 devuelve solo la rutina 2", async () => {
            const response = await filtered("creatorId=7");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [2]);
        });

        test("creatorName=Anthony devuelve solo la rutina 2", async () => {
            const response = await filtered("creatorName=Anthony");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [2]);
        });

        test("validationStatus=Aprobada devuelve 1 y 2", async () => {
            const response = await filtered("validationStatus=Aprobada");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1, 2]);
        });

        test("validationStatus=Rechazada devuelve lista vacía", async () => {
            const response = await filtered("validationStatus=Rechazada");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(response.body.routines, []);
        });

        test("validationStatus=Pendiente devuelve lista vacía con el seed", async () => {
            const response = await filtered("validationStatus=Pendiente");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(response.body.routines, []);
        });

        test("validatorId=6 devuelve 1 y 2", async () => {
            const response = await filtered("validatorId=6");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1, 2]);
        });

        test("minStrength=0.75 devuelve solo la rutina 1", async () => {
            const response = await filtered("minStrength=0.75");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1]);
        });

        test("maxStrength=0.75 devuelve solo la rutina 2", async () => {
            const response = await filtered("maxStrength=0.75");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [2]);
        });

        test("minCardio=0.25 devuelve solo la rutina 2", async () => {
            const response = await filtered("minCardio=0.25");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [2]);
        });

        test("maxCardio=0.25 devuelve solo la rutina 1", async () => {
            const response = await filtered("maxCardio=0.25");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1]);
        });

        test("minExercisesNumber=5 devuelve solo la rutina 1", async () => {
            const response = await filtered("minExercisesNumber=5");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1]);
        });

        test("maxExercisesNumber=4 devuelve solo la rutina 2", async () => {
            const response = await filtered("maxExercisesNumber=4");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [2]);
        });

        test("assignedClientId=9 devuelve solo la rutina 1", async () => {
            const response = await filtered("assignedClientId=9");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [1]);
        });

        test("assignedClientId=10 devuelve solo la rutina 2", async () => {
            const response = await filtered("assignedClientId=10");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(routineIds(response.body.routines), [2]);
        });

        test("sortBy=name&sortOrder=asc devuelve [1, 2]", async () => {
            const response = await filtered("sortBy=name&sortOrder=asc");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(
                response.body.routines.map((routine: any) => routine.id),
                [1, 2],
            );
        });

        test("sortBy=strength&sortOrder=desc devuelve [1, 2]", async () => {
            const response = await filtered(
                "sortBy=strength&sortOrder=desc",
            );
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(
                response.body.routines.map((routine: any) => routine.id),
                [1, 2],
            );
        });

        test("minStrength=2&maxStrength=1 devuelve 400 INVALID_DATA", async () => {
            const response = await filtered("minStrength=2&maxStrength=1");
            assertError(response, 400, "INVALID_DATA");
        });

        test("dateFrom=2999-01-01 devuelve lista vacía", async () => {
            const response = await filtered("dateFrom=2999-01-01");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(response.body.routines, []);
        });

        test("dateTo=2000-01-01 devuelve lista vacía", async () => {
            const response = await filtered("dateTo=2000-01-01");
            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.deepEqual(response.body.routines, []);
        });

        test("validationStatus=Otro devuelve 400 INVALID_DATA", async () => {
            const response = await filtered("validationStatus=Otro");
            assertError(response, 400, "INVALID_DATA");
        });

        test("dateFrom=no-es-fecha devuelve 400 INVALID_DATA", async () => {
            const response = await filtered("dateFrom=no-es-fecha");
            assertError(response, 400, "INVALID_DATA");
        });

        test("minStrength=abc devuelve 400 INVALID_DATA", async () => {
            const response = await filtered("minStrength=abc");
            assertError(response, 400, "INVALID_DATA");
        });
    });

    describe("POST /api/programs/:id/clients", () => {
        test("no inscribe en Activo en un programa inactivo", async () => {
            // El programa 5 está inactivo en el seed.
            const response = await request("POST", "/api/programs/5/clients", {
                token: sessions.admin,
                body: { clientId: 21, state: "Activo" },
            });

            assertError(response, 409, "PROGRAM_INACTIVE");
        });
    });
});
