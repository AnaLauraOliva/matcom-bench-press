/**
 * Pruebas de integración del reporte de abandono de ejercicios (RF-28).
 * Endpoint: GET /api/report/exercise-abandonment
 *
 * Requisitos:
 *   - PostgreSQL levantado, migrado y con los datos de ejemplo (`make db-migrate` y `make db-seed`;
 *     si la base tiene datos extra, usa `make reset` para partir del seed limpio).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * Ejecutar:
 *   npm run test:exercise-abandonment
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import {
    assertError,
    login,
    request,
    SEED_USERS,
} from "./support/api.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const tokens: Record<string, string> = {};

const PREFIX = "__Abandono:";
const PROGRAM_NAME = `${PREFIX} programa__`;
const EXERCISE_NAME = `${PREFIX} ejercicio__`;
const ROUTINE_NAME = `${PREFIX} rutina__`;

const DAY_MS = 24 * 60 * 60 * 1000;

interface ITempFixture {
    readonly programId: number;
    readonly exerciseId: number;
    readonly routineId: number;
    readonly client9SessionId: number;
}

let fixture: ITempFixture;

async function cleanupTempData(): Promise<void> {
    const routines = await prisma.routine.findMany({
        where: { name: { startsWith: PREFIX } },
        select: { idRoutine: true },
    });
    const routineIds = routines.map((routine) => routine.idRoutine);
    if (routineIds.length > 0) {
        const sessions = await prisma.session.findMany({
            where: { idRoutine: { in: routineIds } },
            select: { idSession: true },
        });
        const sessionIds = sessions.map((session) => session.idSession);
        if (sessionIds.length > 0) {
            await prisma.sessionExercise.deleteMany({
                where: { idSession: { in: sessionIds } },
            });
            await prisma.session.deleteMany({
                where: { idSession: { in: sessionIds } },
            });
        }
        await prisma.assignedRoutine.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
        await prisma.includesExercise.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
        await prisma.routineBelongProgram.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
        await prisma.routine.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
    }

    const exercises = await prisma.exercise.findMany({
        where: { name: { startsWith: PREFIX } },
        select: { idExercise: true },
    });
    const exerciseIds = exercises.map((exercise) => exercise.idExercise);
    if (exerciseIds.length > 0) {
        await prisma.sessionExercise.deleteMany({
            where: { idExercise: { in: exerciseIds } },
        });
        await prisma.includesExercise.deleteMany({
            where: { idExercise: { in: exerciseIds } },
        });
        await prisma.exercise.deleteMany({
            where: { idExercise: { in: exerciseIds } },
        });
    }

    await prisma.generateRoutinePermission.deleteMany({
        where: { program: { name: { startsWith: PREFIX } } },
    });
    await prisma.trainingProgram.deleteMany({
        where: { name: { startsWith: PREFIX } },
    });
}

// Un ejercicio con dos clientes: uno lo dejó hace 60 días (abandonado) y otro
// lo hizo ayer (activo). Así la tasa esperada es 50%.
async function createFixture(): Promise<ITempFixture> {
    const program = await prisma.trainingProgram.create({
        data: {
            name: PROGRAM_NAME,
            objective: `${PREFIX} objetivo`,
            description: `${PREFIX} descripción`,
            active: true,
        },
    });

    // El entrenador 7 debe poder ver el programa para probar el alcance.
    await prisma.generateRoutinePermission.create({
        data: { idTrainer: 7, idProgram: program.idProgram },
    });

    const exercise = await prisma.exercise.create({
        data: {
            name: EXERCISE_NAME,
            description: `${PREFIX} descripción del ejercicio`,
            idCreator: 7,
            intensity: "MEDIA",
        },
    });

    const routine = await prisma.routine.create({
        data: {
            name: ROUTINE_NAME,
            strength: 0.4,
            flexibility: 0.3,
            cardio: 0.3,
            exercisesNumber: 1,
            automaticGeneration: false,
            idCreator: 7,
        },
    });

    await prisma.routineBelongProgram.create({
        data: {
            idProgram: program.idProgram,
            idRoutine: routine.idRoutine,
        },
    });
    await prisma.includesExercise.create({
        data: {
            idExercise: exercise.idExercise,
            idRoutine: routine.idRoutine,
        },
    });

    // Dos clientes con la rutina asignada en estado Activo.
    await prisma.assignedRoutine.createMany({
        data: [
            { idClient: 9, idRoutine: routine.idRoutine, state: "Activo" },
            { idClient: 10, idRoutine: routine.idRoutine, state: "Activo" },
        ],
    });

    const abandonedSession = await prisma.session.create({
        data: {
            idRoutine: routine.idRoutine,
            idClient: 9,
            date: new Date(Date.now() - 60 * DAY_MS),
            duration: new Date(Date.UTC(1970, 0, 1, 1, 0)),
            totalRoutineExercises: 1,
            completionRate: 100,
        },
    });
    await prisma.session.create({
        data: {
            idRoutine: routine.idRoutine,
            idClient: 10,
            date: new Date(Date.now() - 1 * DAY_MS),
            duration: new Date(Date.UTC(1970, 0, 1, 1, 0)),
            totalRoutineExercises: 1,
            completionRate: 100,
        },
    });
    await prisma.sessionExercise.createMany({
        data: [
            { idSession: abandonedSession.idSession, idExercise: exercise.idExercise, completed: true },
        ],
    });
    const recentSession = await prisma.session.findFirst({
        where: { idRoutine: routine.idRoutine, idClient: 10 },
        select: { idSession: true },
    });
    assert.ok(recentSession);
    await prisma.sessionExercise.create({
        data: {
            idSession: recentSession.idSession,
            idExercise: exercise.idExercise,
            completed: true,
        },
    });

    return {
        programId: program.idProgram,
        exerciseId: exercise.idExercise,
        routineId: routine.idRoutine,
        client9SessionId: abandonedSession.idSession,
    };
}

function findRow(body: any): any {
    return body.exercises.find(
        (row: any) => row.exerciseId === fixture.exerciseId,
    );
}

describe("Reporte de abandono de ejercicios (GET /api/report/exercise-abandonment)", () => {
    before(async () => {
        tokens.admin = await login(
            SEED_USERS.admin.email,
            SEED_USERS.admin.password,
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
        await cleanupTempData();
        fixture = await createFixture();
    });

    after(async () => {
        await cleanupTempData();
        await prisma.$disconnect();
    });

    describe("Autenticación y permisos", () => {
        test("sin token devuelve 401 AUTHENTICATION_REQUIRED", async () => {
            assertError(
                await request("GET", "/api/report/exercise-abandonment"),
                401,
                "AUTHENTICATION_REQUIRED",
            );
        });

        test("un CLIENT consulta solo su propio top de abandonados", async () => {
            const response = await request(
                "GET",
                "/api/report/exercise-abandonment",
                { token: tokens.client9 },
            );
            assert.equal(response.status, 200);
            assert.ok(
                response.body.exercises.every(
                    (row: any) => row.assignedClients === 1,
                ),
                "el cliente no debe ver datos de otros clientes",
            );
            assert.ok(findRow(response.body));
        });
    });

    describe("Cálculo del abandono", () => {
        test("el ADMIN ve el ejercicio con su creador, programa y tasa", async () => {
            const response = await request(
                "GET",
                "/api/report/exercise-abandonment?limit=10",
                { token: tokens.admin },
            );
            assert.equal(response.status, 200);
            assert.equal(response.body.period.months, 1);
            assert.ok(response.body.period.cutoffDate);
            assert.ok(response.body.generatedAt);

            const row = findRow(response.body);
            assert.ok(row, "el ejercicio temporal debe aparecer en el reporte");
            assert.equal(row.creator.id, 7);
            assert.deepEqual(row.programs, [
                { id: fixture.programId, name: PROGRAM_NAME },
            ]);
            assert.equal(row.assignedClients, 2);
            assert.equal(row.abandonedClients, 1);
            assert.equal(row.abandonmentRate, 50);
            assert.ok(row.rank >= 1);
        });

        test("el resumen concuerda con las filas cuando se traen todas", async () => {
            const response = await request(
                "GET",
                `/api/report/exercise-abandonment?limit=10&programId=${fixture.programId}`,
                { token: tokens.admin },
            );
            assert.equal(response.status, 200);
            const { exercises, summary } = response.body;
            assert.equal(
                exercises.reduce(
                    (total: number, row: any) => total + row.assignedClients,
                    0,
                ),
                summary.assignments,
            );
            assert.equal(
                exercises.reduce(
                    (total: number, row: any) => total + row.abandonedClients,
                    0,
                ),
                summary.abandonedAssignments,
            );
            assert.equal(
                summary.abandonmentRate,
                Math.round(
                    (summary.abandonedAssignments / summary.assignments) *
                        1000,
                ) / 10,
            );
        });

        test("si la última sesión es reciente el ejercicio deja de estar abandonado", async () => {
            await prisma.session.update({
                where: { idSession: fixture.client9SessionId },
                data: { date: new Date(Date.now() - 1 * DAY_MS) },
            });

            try {
                const response = await request(
                    "GET",
                    `/api/report/exercise-abandonment?limit=10&programId=${fixture.programId}`,
                    { token: tokens.admin },
                );
                assert.equal(response.status, 200);
                const row = findRow(response.body);
                assert.ok(row);
                assert.equal(row.abandonedClients, 0);
                assert.equal(row.abandonmentRate, 0);

                // Para el CLIENT el ejercicio realizado recientemente ni
                // siquiera aparece: solo ve sus ejercicios abandonados.
                const client = await request(
                    "GET",
                    `/api/report/exercise-abandonment?limit=10&programId=${fixture.programId}`,
                    { token: tokens.client9 },
                );
                assert.equal(client.status, 200);
                assert.equal(findRow(client.body), undefined);
            } finally {
                // Se restaura el escenario para las demás pruebas.
                await prisma.session.update({
                    where: { idSession: fixture.client9SessionId },
                    data: { date: new Date(Date.now() - 60 * DAY_MS) },
                });
            }
        });

        test("un ejercicio no completado no cuenta como ejecución reciente", async () => {
            const extraSession = await prisma.session.create({
                data: {
                    idRoutine: fixture.routineId,
                    idClient: 9,
                    date: new Date(),
                    duration: new Date(Date.UTC(1970, 0, 1, 0, 30)),
                    totalRoutineExercises: 1,
                    completionRate: 0,
                },
            });
            await prisma.sessionExercise.create({
                data: {
                    idSession: extraSession.idSession,
                    idExercise: fixture.exerciseId,
                    completed: false,
                },
            });

            try {
                const response = await request(
                    "GET",
                    `/api/report/exercise-abandonment?limit=10&programId=${fixture.programId}`,
                    { token: tokens.admin },
                );
                assert.equal(response.status, 200);
                const row = findRow(response.body);
                assert.ok(row);
                assert.equal(row.abandonedClients, 1);
                assert.equal(row.abandonmentRate, 50);
            } finally {
                await prisma.sessionExercise.deleteMany({
                    where: { idSession: extraSession.idSession },
                });
                await prisma.session.delete({
                    where: { idSession: extraSession.idSession },
                });
            }
        });

        test("un cliente que nunca hizo el ejercicio no cuenta como abandonado", async () => {
            await prisma.assignedRoutine.create({
                data: {
                    idClient: 11,
                    idRoutine: fixture.routineId,
                    state: "Activo",
                },
            });

            try {
                const response = await request(
                    "GET",
                    `/api/report/exercise-abandonment?limit=10&programId=${fixture.programId}`,
                    { token: tokens.admin },
                );
                assert.equal(response.status, 200);
                const row = findRow(response.body);
                assert.ok(row);
                // El cliente 11 está asignado pero no lo ejecutó nunca.
                assert.equal(row.assignedClients, 3);
                assert.equal(row.abandonedClients, 1);
                assert.equal(row.abandonmentRate, 33.3);
            } finally {
                await prisma.assignedRoutine.deleteMany({
                    where: {
                        idClient: 11,
                        idRoutine: fixture.routineId,
                    },
                });
            }
        });
    });

    describe("Filtros y alcance", () => {
        test("programId limita el reporte a ese programa", async () => {
            const included = await request(
                "GET",
                `/api/report/exercise-abandonment?programId=${fixture.programId}`,
                { token: tokens.admin },
            );
            assert.equal(included.status, 200);
            assert.ok(findRow(included.body));
            assert.ok(
                included.body.exercises.every((row: any) =>
                    row.programs.some(
                        (program: any) => program.id === fixture.programId,
                    ),
                ),
            );

            const excluded = await request(
                "GET",
                "/api/report/exercise-abandonment?programId=2",
                { token: tokens.admin },
            );
            assert.equal(excluded.status, 200);
            assert.equal(findRow(excluded.body), undefined);
        });

        test("el TRAINER con permiso ve el programa y el que no lo tiene no", async () => {
            const withAccess = await request(
                "GET",
                "/api/report/exercise-abandonment?limit=10",
                { token: tokens.trainer7 },
            );
            assert.equal(withAccess.status, 200);
            assert.ok(findRow(withAccess.body));

            const withoutAccess = await request(
                "GET",
                "/api/report/exercise-abandonment?limit=10",
                { token: tokens.trainer8 },
            );
            assert.equal(withoutAccess.status, 200);
            assert.equal(findRow(withoutAccess.body), undefined);
        });

        test("el CLIENT ve como máximo 10 ejercicios abandonados", async () => {
            const many = await request(
                "GET",
                "/api/report/exercise-abandonment?limit=10",
                { token: tokens.client9 },
            );
            assert.equal(many.status, 200);
            assert.ok(many.body.exercises.length <= 10);
            assert.ok(
                many.body.exercises.every(
                    (row: any) =>
                        row.assignedClients === 1 &&
                        row.abandonedClients === 1 &&
                        row.abandonmentRate === 100,
                ),
            );
            assert.ok(findRow(many.body));

            const one = await request(
                "GET",
                "/api/report/exercise-abandonment?limit=1",
                { token: tokens.client9 },
            );
            assert.equal(one.status, 200);
            assert.equal(one.body.exercises.length, 1);
        });

        test("limit por defecto es 10 y fuera de rango devuelve 400", async () => {
            const response = await request(
                "GET",
                "/api/report/exercise-abandonment",
                { token: tokens.admin },
            );
            assert.equal(response.status, 200);
            assert.ok(response.body.exercises.length <= 10);

            assertError(
                await request(
                    "GET",
                    "/api/report/exercise-abandonment?limit=0",
                    { token: tokens.admin },
                ),
                400,
                "INVALID_DATA",
            );
            assertError(
                await request(
                    "GET",
                    "/api/report/exercise-abandonment?limit=11",
                    { token: tokens.admin },
                ),
                400,
                "INVALID_DATA",
            );
            assertError(
                await request(
                    "GET",
                    "/api/report/exercise-abandonment?limit=51",
                    { token: tokens.admin },
                ),
                400,
                "INVALID_DATA",
            );
        });
    });
});
