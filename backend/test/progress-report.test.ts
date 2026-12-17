/**
 * Pruebas de integración del reporte de progreso (GET /api/report/progress).
 *
 * Requisitos:
 *   - PostgreSQL levantado, migrado y con los datos de ejemplo (`make db-migrate` y `make db-seed`;
 *     si la base tiene datos extra, usa `make reset` para partir del seed limpio).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * Ejecutar:
 *   npm run test:progress-report
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import { minutesToUtcTimeDate } from "../src/domain/entities/sessions/training-session.js";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import { assertError, login, request, SEED_USERS } from "./support/api.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const tokens: Record<string, string> = {};

// Datos temporales para comprobar que una rutina no atribuye progreso a un
// programa en el que el cliente no está inscrito.
const TEMP_PREFIX = "__Progreso:";
const TEMP_PROGRAM_NAME = `${TEMP_PREFIX} programa no inscrito__`;
const TEMP_ROUTINE_NAME = `${TEMP_PREFIX} rutina de programa no inscrito__`;
const TEMP_MIXED_ROUTINE_NAME = `${TEMP_PREFIX} rutina en programa inscrito y no inscrito__`;

async function cleanupTempData(): Promise<void> {
    const routines = await prisma.routine.findMany({
        where: { name: { startsWith: TEMP_PREFIX } },
        select: { idRoutine: true },
    });
    const routineIds = routines.map((routine) => routine.idRoutine);
    if (routineIds.length > 0) {
        await prisma.session.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
        await prisma.assignedRoutine.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
        await prisma.routineBelongProgram.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
        await prisma.routine.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
    }

    await prisma.trainingProgram.deleteMany({
        where: { name: { startsWith: TEMP_PREFIX } },
    });
}

describe("Reporte de progreso (GET /api/report/progress)", () => {
    before(async () => {
        tokens.admin = await login(
            SEED_USERS.admin.email,
            SEED_USERS.admin.password,
        );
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
        tokens.client14 = await login(
            SEED_USERS.client14.email,
            SEED_USERS.client14.password,
        );
        await cleanupTempData();
    });

    after(async () => {
        await cleanupTempData();
        await prisma.$disconnect();
    });

    describe("Autenticación y permisos", () => {
        test("sin token devuelve 401 AUTHENTICATION_REQUIRED", async () => {
            assertError(
                await request("GET", "/api/report/progress"),
                401,
                "AUTHENTICATION_REQUIRED",
            );
        });

        test("CLIENT consulta su propio progreso y no el de otro cliente", async () => {
            const own = await request(
                "GET",
                "/api/report/progress?recentLimit=2",
                { token: tokens.client9 },
            );
            assert.equal(own.status, 200);
            assert.deepEqual(own.body.client, { id: 9, name: "Light Yagami" });
            // El seed registra 3 sesiones para Light. La prueba no debe depender
            // de sesiones que otras suites dejen en la base de datos.
            assert.ok(own.body.summary.sessions >= 3);
            assert.equal(
                own.body.byRoutine.reduce(
                    (total: number, point: any) => total + point.sessions,
                    0,
                ),
                own.body.summary.sessions,
            );
            assert.ok(
                own.body.recentSessions.every(
                    (session: any) => session.clientId === 9,
                ),
            );
            assert.equal(own.body.recentSessions.length, 2);
            assert.equal(
                "completionRateChange" in own.body.summary,
                false,
            );

            assertError(
                await request("GET", "/api/report/progress?clientId=10", {
                    token: tokens.client9,
                }),
                403,
                "SESSION_ACCESS_DENIED",
            );
        });

        test("TRAINER ve solo sus programas; no consulta clientes fuera de ellos", async () => {
            const aggregate = await request("GET", "/api/report/progress", {
                token: tokens.trainer7,
            });
            assert.equal(aggregate.status, 200);
            assert.equal(aggregate.body.client, null);
            assert.deepEqual(
                aggregate.body.byProgram.map((point: any) => point.programId),
                [2],
            );

            const client9 = await request(
                "GET",
                "/api/report/progress?clientId=9",
                { token: tokens.trainer7 },
            );
            assert.equal(client9.status, 200);
            assert.deepEqual(client9.body.client, {
                id: 9,
                name: "Light Yagami",
            });
            assert.deepEqual(
                client9.body.byProgram.map((point: any) => point.programId),
                [2],
            );

            // El entrenador 8 trabaja en el programa 3, donde Light no está inscrito.
            assertError(
                await request("GET", "/api/report/progress?clientId=9", {
                    token: tokens.trainer8,
                }),
                404,
                "CLIENT_NOT_FOUND",
            );
        });

        test("ADMIN consulta cualquier cliente y recibe 404 si no existe", async () => {
            const adminView = await request(
                "GET",
                "/api/report/progress?clientId=10",
                { token: tokens.admin },
            );
            assert.equal(adminView.status, 200);
            assert.deepEqual(adminView.body.client, {
                id: 10,
                name: "Derek Hale",
            });

            assertError(
                await request("GET", "/api/report/progress?clientId=999999", {
                    token: tokens.admin,
                }),
                404,
                "CLIENT_NOT_FOUND",
            );
        });
    });

    describe("Filtros y programas", () => {
        test("rechaza un rango de fechas inválido", async () => {
            assertError(
                await request(
                    "GET",
                    "/api/report/progress?dateFrom=2026-12-10&dateTo=2026-01-01",
                    { token: tokens.admin },
                ),
                400,
                "INVALID_DATA",
            );
        });

        test("programId acota el resumen y byProgram a ese programa", async () => {
            const filtered = await request(
                "GET",
                "/api/report/progress?clientId=9&programId=1",
                { token: tokens.admin },
            );
            assert.equal(filtered.status, 200);
            assert.deepEqual(
                filtered.body.byProgram.map(
                    (point: any) => point.programId,
                ),
                [1],
            );
            assert.equal(
                filtered.body.byProgram[0]?.sessions,
                filtered.body.summary.sessions,
            );
        });

        test("incluye programas recibidos sin sesiones con métricas en cero", async () => {
            const report = await request("GET", "/api/report/progress", {
                token: tokens.client14,
            });
            assert.equal(report.status, 200);
            assert.deepEqual(report.body.client, {
                id: 14,
                name: "Laura Méndez",
            });
            assert.equal(report.body.summary.sessions, 0);

            const program1 = report.body.byProgram.find(
                (point: any) => point.programId === 1,
            );
            assert.ok(program1, "Debe aparecer el programa 1");
            assert.equal(program1.sessions, 0);
            assert.equal(program1.totalMinutes, 0);
            assert.equal(program1.averageDurationMinutes, 0);
            assert.equal(program1.averageCompletionRate, 0);
            assert.equal(program1.firstSessionDate, null);
            assert.equal(program1.lastSessionDate, null);
            assert.equal("completionRateChange" in program1, false);
        });

        test("una rutina no atribuye progreso a un programa que el cliente no tiene", async () => {
            const beforeReport = await request(
                "GET",
                "/api/report/progress?clientId=10",
                { token: tokens.admin },
            );
            const beforeProgram2 = await request(
                "GET",
                "/api/report/progress?clientId=10&programId=2",
                { token: tokens.admin },
            );
            assert.equal(beforeReport.status, 200);
            assert.equal(beforeProgram2.status, 200);

            const program = await prisma.trainingProgram.create({
                data: {
                    name: TEMP_PROGRAM_NAME,
                    objective: "Prueba de programa no inscrito",
                    description:
                        "Programa temporal para verificar la atribución de progreso.",
                },
            });
            const routine = await prisma.routine.create({
                data: {
                    name: TEMP_ROUTINE_NAME,
                    date: new Date("2026-12-01"),
                    strength: 1,
                    flexibility: 0,
                    cardio: 0,
                    exercisesNumber: 4,
                    automaticGeneration: false,
                    idCreator: 6,
                },
            });

            try {
                await prisma.routineBelongProgram.create({
                    data: {
                        idProgram: program.idProgram,
                        idRoutine: routine.idRoutine,
                    },
                });
                await prisma.assignedRoutine.create({
                    data: {
                        idClient: 10,
                        idRoutine: routine.idRoutine,
                        state: "Activo",
                    },
                });
                await prisma.session.create({
                    data: {
                        idClient: 10,
                        idRoutine: routine.idRoutine,
                        date: new Date("2026-12-01"),
                        duration: minutesToUtcTimeDate(50),
                        totalRoutineExercises: 4,
                        completionRate: 50,
                        observations:
                            "Sesión temporal en una rutina de un programa no inscrito.",
                    },
                });

                const afterReport = await request(
                    "GET",
                    "/api/report/progress?clientId=10",
                    { token: tokens.admin },
                );
                assert.equal(afterReport.status, 200);

                // La sesión sigue contando en el progreso global y por rutina...
                assert.equal(
                    afterReport.body.summary.sessions,
                    beforeReport.body.summary.sessions + 1,
                );
                assert.ok(
                    afterReport.body.byRoutine.some(
                        (point: any) =>
                            point.routineId === routine.idRoutine,
                    ),
                );

                // ...pero no se atribuye al programa no inscrito ni altera el
                // programa 2, que sí tiene asignado.
                assert.ok(
                    !afterReport.body.byProgram.some(
                        (point: any) =>
                            point.programId === program.idProgram,
                    ),
                );
                const program2 = afterReport.body.byProgram.find(
                    (point: any) => point.programId === 2,
                );
                const beforeProgram2Point = beforeProgram2.body.byProgram.find(
                    (point: any) => point.programId === 2,
                );
                assert.ok(program2);
                assert.ok(beforeProgram2Point);
                assert.equal(
                    program2.sessions,
                    beforeProgram2Point.sessions,
                );

                // Al filtrar por el programa no inscrito no hay progreso.
                const filtered = await request(
                    "GET",
                    `/api/report/progress?clientId=10&programId=${program.idProgram}`,
                    { token: tokens.admin },
                );
                assert.equal(filtered.status, 200);
                assert.equal(filtered.body.summary.sessions, 0);
                assert.deepEqual(filtered.body.byProgram, []);
            } finally {
                await cleanupTempData();
            }
        });
        test("una rutina en dos programas suma solo al programa en el que el cliente está inscrito", async () => {
            const beforeReport = await request(
                "GET",
                "/api/report/progress?clientId=10",
                { token: tokens.admin },
            );
            const beforeProgram2 = await request(
                "GET",
                "/api/report/progress?clientId=10&programId=2",
                { token: tokens.admin },
            );
            assert.equal(beforeReport.status, 200);
            assert.equal(beforeProgram2.status, 200);

            const enrolledProgram = await prisma.trainingProgram.findUnique({
                where: { idProgram: 2 },
            });
            assert.ok(enrolledProgram);

            const otherProgram = await prisma.trainingProgram.create({
                data: {
                    name: `${TEMP_PREFIX} programa mixto no inscrito__`,
                    objective: "Prueba de rutina compartida",
                    description:
                        "Programa temporal para verificar la atribución cuando la rutina pertenece a dos programas.",
                },
            });
            const routine = await prisma.routine.create({
                data: {
                    name: TEMP_MIXED_ROUTINE_NAME,
                    date: new Date("2026-12-02"),
                    strength: 1,
                    flexibility: 0,
                    cardio: 0,
                    exercisesNumber: 4,
                    automaticGeneration: false,
                    idCreator: 6,
                },
            });

            try {
                // La misma rutina pertenece al programa en el que el cliente
                // está inscrito y a otro en el que no.
                await prisma.routineBelongProgram.createMany({
                    data: [
                        {
                            idProgram: enrolledProgram.idProgram,
                            idRoutine: routine.idRoutine,
                        },
                        {
                            idProgram: otherProgram.idProgram,
                            idRoutine: routine.idRoutine,
                        },
                    ],
                });
                await prisma.assignedRoutine.create({
                    data: {
                        idClient: 10,
                        idRoutine: routine.idRoutine,
                        state: "Activo",
                    },
                });
                await prisma.session.create({
                    data: {
                        idClient: 10,
                        idRoutine: routine.idRoutine,
                        date: new Date("2026-12-02"),
                        duration: minutesToUtcTimeDate(55),
                        totalRoutineExercises: 4,
                        completionRate: 75,
                        observations:
                            "Sesión temporal de una rutina compartida entre dos programas.",
                    },
                });

                const afterReport = await request(
                    "GET",
                    "/api/report/progress?clientId=10",
                    { token: tokens.admin },
                );
                assert.equal(afterReport.status, 200);
                assert.equal(
                    afterReport.body.summary.sessions,
                    beforeReport.body.summary.sessions + 1,
                );

                const program2After = afterReport.body.byProgram.find(
                    (point: any) => point.programId === 2,
                );
                const program2Before = beforeProgram2.body.byProgram.find(
                    (point: any) => point.programId === 2,
                );
                assert.ok(program2After);
                assert.ok(program2Before);
                // El programa inscrito recibe la sesión...
                assert.equal(
                    program2After.sessions,
                    program2Before.sessions + 1,
                );
                // ...y el no inscrito no aparece.
                assert.ok(
                    !afterReport.body.byProgram.some(
                        (point: any) =>
                            point.programId === otherProgram.idProgram,
                    ),
                );

                // Filtrando por el programa inscrito, la rutina compartida cuenta.
                const enrolledFilter = await request(
                    "GET",
                    "/api/report/progress?clientId=10&programId=2",
                    { token: tokens.admin },
                );
                assert.equal(enrolledFilter.status, 200);
                assert.equal(
                    enrolledFilter.body.summary.sessions,
                    beforeProgram2.body.summary.sessions + 1,
                );

                // Filtrando por el no inscrito, no hay progreso.
                const otherFilter = await request(
                    "GET",
                    `/api/report/progress?clientId=10&programId=${otherProgram.idProgram}`,
                    { token: tokens.admin },
                );
                assert.equal(otherFilter.status, 200);
                assert.equal(otherFilter.body.summary.sessions, 0);
                assert.deepEqual(otherFilter.body.byProgram, []);
            } finally {
                await cleanupTempData();
            }
        });
    });
});
