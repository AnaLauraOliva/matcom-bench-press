/**
 * Pruebas de integración del registro y consulta de sesiones de entrenamiento.
 *
 * Requisitos:
 *   - PostgreSQL levantado, migrado y con los datos de ejemplo (`make db-migrate` y `make db-seed`;
 *     si la base tiene datos extra, usa `make reset` para partir del seed limpio).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * Ejecutar:
 *   npm run test:sessions
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import { assertError, login, request, SEED_USERS } from "./support/api.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const tokens: Record<string, string> = {};
const createdSessionIds: number[] = [];

// La prueba de asignación inactiva modifica esta fila. Se guarda su estado
// original para restaurarlo al terminar y no contaminar otras suites.
const ASSIGNMENT = { idClient: 11, idRoutine: 1 } as const;
let originalAssignmentState: string | null = null;

describe("Sesiones de entrenamiento (POST / GET /api/sessions)", () => {
    before(async () => {
        const existing = await prisma.assignedRoutine.findUnique({
            where: { idClient_idRoutine: ASSIGNMENT },
            select: { state: true },
        });
        originalAssignmentState = existing?.state ?? null;

        tokens.admin = await login(SEED_USERS.admin.email, SEED_USERS.admin.password);
        tokens.headTrainer = await login(
            SEED_USERS.headTrainer.email,
            SEED_USERS.headTrainer.password,
        );
        tokens.trainer7 = await login(
            SEED_USERS.trainer7.email,
            SEED_USERS.trainer7.password,
        );
        tokens.trainer8 = await login(
            SEED_USERS.trainer8.email,
            SEED_USERS.trainer8.password,
        );
        tokens.client9 = await login(
            SEED_USERS.client9.email,
            SEED_USERS.client9.password,
        );
        tokens.client10 = await login(
            SEED_USERS.client10.email,
            SEED_USERS.client10.password,
        );
        tokens.client11 = await login(
            SEED_USERS.client11.email,
            SEED_USERS.client11.password,
        );
    });

    after(async () => {
        try {
            if (originalAssignmentState === null) {
                await prisma.assignedRoutine.deleteMany({
                    where: { idClient: 11, idRoutine: 1 },
                });
            } else {
                await prisma.assignedRoutine.upsert({
                    where: { idClient_idRoutine: ASSIGNMENT },
                    create: { ...ASSIGNMENT, state: originalAssignmentState },
                    update: { state: originalAssignmentState },
                });
            }
        } finally {
            try {
                if (createdSessionIds.length > 0) {
                    await prisma.session.deleteMany({
                        where: { idSession: { in: createdSessionIds } },
                    });
                }
            } finally {
                await prisma.$disconnect();
            }
        }
    });

    describe("Autenticación y control de acceso", () => {
        test("sin token devuelve 401 AUTHENTICATION_REQUIRED", async () => {
            assertError(
                await request("GET", "/api/sessions"),
                401,
                "AUTHENTICATION_REQUIRED",
            );
            assertError(
                await request("POST", "/api/sessions", {
                    body: {
                        routineId: 1,
                        durationMinutes: 45,
                        exercises: [{ exerciseId: 1, completed: true }],
                    },
                }),
                401,
                "AUTHENTICATION_REQUIRED",
            );
        });

        test("ADMIN, TRAINER y HEAD_TRAINER no pueden registrar sesiones (403 SESSION_ACCESS_DENIED)", async () => {
            for (const role of ["admin", "trainer7", "headTrainer"] as const) {
                assertError(
                    await request("POST", "/api/sessions", {
                        token: tokens[role],
                        body: {
                            routineId: 1,
                            durationMinutes: 45,
                            exercises: [{ exerciseId: 1, completed: true }],
                        },
                    }),
                    403,
                    "SESSION_ACCESS_DENIED",
                );
            }
        });
    });

    describe("POST /api/sessions - validaciones y registro", () => {
        test("rechaza rutina inexistente (404) o no asignada al cliente (403)", async () => {
            assertError(
                await request("POST", "/api/sessions", {
                    token: tokens.client9,
                    body: {
                        routineId: 999999,
                        durationMinutes: 30,
                        exercises: [{ exerciseId: 1, completed: true }],
                    },
                }),
                404,
                "ROUTINE_NOT_FOUND",
            );

            assertError(
                await request("POST", "/api/sessions", {
                    token: tokens.client9,
                    body: {
                        routineId: 2,
                        durationMinutes: 30,
                        exercises: [{ exerciseId: 5, completed: true }],
                    },
                }),
                403,
                "ROUTINE_ACCESS_DENIED",
            );
        });

        test("rechaza rutina asignada en estado Inactivo (409 ROUTINE_ASSIGNMENT_NOT_ACTIVE)", async () => {
            const assign = await request("POST", "/api/routines/1/assignments", {
                token: tokens.admin,
                body: { clientId: 11 },
            });
            assert.ok(
                assign.status === 201 || assign.status === 409,
                `Estado inesperado al asignar: ${assign.status}`,
            );

            const deactivate = await request(
                "PATCH",
                "/api/routines/1/assignments/11",
                {
                    token: tokens.admin,
                    body: { state: "Inactivo" },
                },
            );
            assert.equal(deactivate.status, 200);

            assertError(
                await request("POST", "/api/sessions", {
                    token: tokens.client11,
                    body: {
                        routineId: 1,
                        durationMinutes: 30,
                        exercises: [{ exerciseId: 1, completed: true }],
                    },
                }),
                409,
                "ROUTINE_ASSIGNMENT_NOT_ACTIVE",
            );
        });

        test("evita registros inconsistentes (ejercicios ajenos, repetidos, lista vacía, fecha futura, duración inválida)", async () => {
            assertError(
                await request("POST", "/api/sessions", {
                    token: tokens.client9,
                    body: {
                        routineId: 1,
                        durationMinutes: 30,
                        exercises: [
                            { exerciseId: 1, completed: true },
                            { exerciseId: 10, completed: false }, // 10 no está en rutina 1
                        ],
                    },
                }),
                400,
                "INVALID_SESSION_DATA",
            );

            assertError(
                await request("POST", "/api/sessions", {
                    token: tokens.client9,
                    body: {
                        routineId: 1,
                        durationMinutes: 30,
                        exercises: [
                            { exerciseId: 1, completed: true },
                            { exerciseId: 1, completed: false },
                        ],
                    },
                }),
                400,
                "INVALID_DATA",
            );

            assertError(
                await request("POST", "/api/sessions", {
                    token: tokens.client9,
                    body: {
                        routineId: 1,
                        durationMinutes: 30,
                        exercises: [],
                    },
                }),
                400,
                "INVALID_DATA",
            );

            const tomorrow = new Date(Date.now() + 86_400_000 * 2)
                .toISOString()
                .slice(0, 10);
            assertError(
                await request("POST", "/api/sessions", {
                    token: tokens.client9,
                    body: {
                        routineId: 1,
                        date: tomorrow,
                        durationMinutes: 30,
                        exercises: [{ exerciseId: 1, completed: true }],
                    },
                }),
                400,
                "INVALID_SESSION_DATA",
            );

            assertError(
                await request("POST", "/api/sessions", {
                    token: tokens.client9,
                    body: {
                        routineId: 1,
                        durationMinutes: 0,
                        exercises: [{ exerciseId: 1, completed: false }],
                    },
                }),
                400,
                "INVALID_DATA",
            );
        });

        test("registra sesión parcial con notas por ejercicio, calcula tasa y garantiza persistencia", async () => {
            // Rutina 1 tiene 5 ejercicios: [1, 2, 3, 4, 7]
            const createRes = await request("POST", "/api/sessions", {
                token: tokens.client9,
                body: {
                    routineId: 1,
                    date: "2026-10-21",
                    durationMinutes: 65,
                    observations: "  Buen progreso en pecho y espalda  ",
                    exercises: [
                        {
                            exerciseId: 1,
                            completed: true,
                            notes: "  Subí 5kg en barra  ",
                        },
                        { exerciseId: 2, completed: false, notes: "Molestia en rodilla" },
                        { exerciseId: 3, completed: true },
                        { exerciseId: 4, completed: false, notes: "   " },
                    ],
                },
            });
            assert.equal(
                createRes.status,
                201,
                `Error registrando sesión: ${JSON.stringify(createRes.body)}`,
            );
            const created = createRes.body.session;
            assert.equal(typeof created.id, "number");
            createdSessionIds.push(created.id);
            assert.equal(created.clientId, 9);
            assert.equal(created.routineId, 1);
            assert.equal(created.durationMinutes, 65);
            assert.equal(
                created.observations,
                "Buen progreso en pecho y espalda",
            );
            assert.equal(created.executedExercisesCount, 4);
            assert.equal(created.completedExercisesCount, 2);
            assert.equal(created.totalRoutineExercises, 5);
            assert.equal(created.completionRate, 40);
            assert.deepEqual(created.exercises, [
                {
                    exerciseId: 1,
                    exerciseName: "Press de banca",
                    completed: true,
                    notes: "Subí 5kg en barra",
                },
                {
                    exerciseId: 2,
                    exerciseName: "Sentadilla",
                    completed: false,
                    notes: "Molestia en rodilla",
                },
                {
                    exerciseId: 3,
                    exerciseName: "Remo con mancuerna",
                    completed: true,
                    notes: null,
                },
                {
                    exerciseId: 4,
                    exerciseName: "Curl de bíceps",
                    completed: false,
                    notes: null,
                },
            ]);

            // Verificar persistencia consultando detalle y listado
            const detailRes = await request("GET", `/api/sessions/${created.id}`, {
                token: tokens.client9,
            });
            assert.equal(detailRes.status, 200);
            assert.equal(detailRes.body.session.id, created.id);
            assert.equal(detailRes.body.session.completionRate, 40);
            assert.deepEqual(detailRes.body.session.exercises, created.exercises);
        });

        test("registra sesión sin fecha ni observaciones usando fecha actual por defecto", async () => {
            const createRes = await request("POST", "/api/sessions", {
                token: tokens.client10,
                body: {
                    routineId: 2,
                    durationMinutes: 50,
                    exercises: [
                        { exerciseId: 5, completed: true },
                        { exerciseId: 6, completed: true, notes: "Ritmo constante" },
                        { exerciseId: 7, completed: true },
                        { exerciseId: 2, completed: true },
                    ],
                },
            });
            assert.equal(createRes.status, 201);
            const session = createRes.body.session;
            assert.equal(typeof session.id, "number");
            createdSessionIds.push(session.id);
            assert.equal(session.clientId, 10);
            assert.equal(session.routineId, 2);
            assert.equal(session.observations, null);
            assert.equal(session.completionRate, 100);
            assert.equal(session.totalRoutineExercises, 4);
            assert.equal(session.exercises.length, 4);
            assert.equal(
                session.date.slice(0, 10),
                new Date().toISOString().slice(0, 10),
            );
        });
    });

    describe("GET /api/sessions y GET /api/sessions/:id - historial y permisos", () => {
        test("CLIENT solo ve sus sesiones y recibe 403 al filtrar por otro clientId", async () => {
            const own = await request("GET", "/api/sessions", {
                token: tokens.client9,
            });
            assert.equal(own.status, 200);
            assert.ok(own.body.items.length >= 4);
            assert.ok(own.body.items.every((s: any) => s.clientId === 9));
            assert.ok(own.body.items.every((s: any) => Array.isArray(s.exercises)));

            assertError(
                await request("GET", "/api/sessions?clientId=10", {
                    token: tokens.client9,
                }),
                403,
                "SESSION_ACCESS_DENIED",
            );

            assertError(
                await request("GET", "/api/sessions/4", {
                    token: tokens.client9,
                }),
                403,
                "SESSION_ACCESS_DENIED",
            );
        });

        test("TRAINER solo ve sesiones de sus programas autorizados; ADMIN ve todas", async () => {
            const t8List = await request("GET", "/api/sessions", {
                token: tokens.trainer8,
            });
            assert.equal(t8List.status, 200);
            assert.equal(t8List.body.total, 0);

            assertError(
                await request("GET", "/api/sessions/1", {
                    token: tokens.trainer8,
                }),
                403,
                "SESSION_ACCESS_DENIED",
            );

            const t7List = await request("GET", "/api/sessions", {
                token: tokens.trainer7,
            });
            assert.equal(t7List.status, 200);
            assert.ok(t7List.body.total >= 5);

            const t7Detail = await request("GET", "/api/sessions/1", {
                token: tokens.trainer7,
            });
            assert.equal(t7Detail.status, 200);
            assert.ok(Array.isArray(t7Detail.body.session.exercises));
            assert.ok(t7Detail.body.session.exercises.length > 0);

            const adminFiltered = await request(
                "GET",
                "/api/sessions?clientId=9&routineId=1&dateFrom=2026-10-15&dateTo=2026-10-21&limit=2&page=1",
                { token: tokens.admin },
            );
            assert.equal(adminFiltered.status, 200);
            assert.equal(adminFiltered.body.limit, 2);
            assert.equal(adminFiltered.body.items.length, 2);
            assert.ok(
                adminFiltered.body.items[0].date >= adminFiltered.body.items[1].date,
            );
        });

        test("devuelve 404 SESSION_NOT_FOUND para id inexistente y 400 para filtros inválidos", async () => {
            assertError(
                await request("GET", "/api/sessions/999999", {
                    token: tokens.admin,
                }),
                404,
                "SESSION_NOT_FOUND",
            );

            assertError(
                await request(
                    "GET",
                    "/api/sessions?dateFrom=2026-11-10&dateTo=2026-11-01",
                    { token: tokens.admin },
                ),
                400,
                "INVALID_DATA",
            );
        });
    });

});
