/**
 * Pruebas de integración del reporte de desempeño de clientes en rutinas por intensidad.
 * Endpoint: GET /api/report/routine-performance
 *
 * Requisitos:
 *   - PostgreSQL levantado, migrado y con los datos de ejemplo (`make db-migrate` y `make db-seed`;
 *     si la base tiene datos extra, usa `make reset` para partir del seed limpio).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * Ejecutar:
 *   npm run test:routine-performance
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import { minutesToUtcTimeDate } from "../src/domain/entities/sessions/training-session.js";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import { assertError, login, request, SEED_USERS } from "./support/api.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const tokens: Record<string, string> = {};

const PREFIX = "__RendimientoRutina:";

interface ITempFixture {
    readonly allowedProgramId: number;
    readonly restrictedProgramId: number;
    readonly lowExerciseId: number;
    readonly mediumExerciseId: number;
    readonly highExerciseId: number;
    readonly sharedRoutineId: number;
    readonly secondRoutineId: number;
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
        await prisma.validateRoutine.deleteMany({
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

    const programs = await prisma.trainingProgram.findMany({
        where: { name: { startsWith: PREFIX } },
        select: { idProgram: true },
    });
    const programIds = programs.map((program) => program.idProgram);
    if (programIds.length > 0) {
        await prisma.programEnrollment.deleteMany({
            where: { idProgram: { in: programIds } },
        });
        await prisma.generateRoutinePermission.deleteMany({
            where: { idProgram: { in: programIds } },
        });
        await prisma.validateRoutinePermission.deleteMany({
            where: { idProgram: { in: programIds } },
        });
        await prisma.trainingProgram.deleteMany({
            where: { idProgram: { in: programIds } },
        });
    }
}

async function createFixture(): Promise<ITempFixture> {
    const allowedProgram = await prisma.trainingProgram.create({
        data: {
            name: `${PREFIX} programa permitido__`,
            objective: `${PREFIX} objetivo`,
            description: `${PREFIX} descripción`,
            active: true,
        },
    });
    const restrictedProgram = await prisma.trainingProgram.create({
        data: {
            name: `${PREFIX} programa restringido__`,
            objective: `${PREFIX} objetivo 2`,
            description: `${PREFIX} descripción 2`,
            active: true,
        },
    });

    // Entrenador 7 genera en el programa permitido; jefe de sala 6 solo valida en el restringido.
    await prisma.generateRoutinePermission.create({
        data: { idTrainer: 7, idProgram: allowedProgram.idProgram },
    });
    await prisma.validateRoutinePermission.create({
        data: { idTrainer: 6, idProgram: restrictedProgram.idProgram },
    });

    // Cliente 9 y 10 inscritos en el programa permitido; cliente 14 solo en el restringido.
    await prisma.programEnrollment.createMany({
        data: [
            { idClient: 9, idProgram: allowedProgram.idProgram, state: "Activo" },
            { idClient: 10, idProgram: allowedProgram.idProgram, state: "Activo" },
            { idClient: 14, idProgram: restrictedProgram.idProgram, state: "Activo" },
        ],
    });

    const lowExercise = await prisma.exercise.create({
        data: {
            name: `${PREFIX} ejercicio baja__`,
            description: `${PREFIX} desc baja`,
            idCreator: 7,
            intensity: "BAJA",
        },
    });
    const mediumExercise = await prisma.exercise.create({
        data: {
            name: `${PREFIX} ejercicio media__`,
            description: `${PREFIX} desc media`,
            idCreator: 7,
            intensity: "MEDIA",
        },
    });
    const highExercise = await prisma.exercise.create({
        data: {
            name: `${PREFIX} ejercicio alta__`,
            description: `${PREFIX} desc alta`,
            idCreator: 7,
            intensity: "ALTA",
        },
    });

    const sharedRoutine = await prisma.routine.create({
        data: {
            name: `${PREFIX} rutina compartida__`,
            date: new Date("2026-10-01"),
            strength: 0.5,
            flexibility: 0.25,
            cardio: 0.25,
            exercisesNumber: 3,
            automaticGeneration: false,
            idCreator: 7,
        },
    });
    const secondRoutine = await prisma.routine.create({
        data: {
            name: `${PREFIX} rutina secundaria__`,
            date: new Date("2026-10-02"),
            strength: 1,
            flexibility: 0,
            cardio: 0,
            exercisesNumber: 2,
            automaticGeneration: false,
            idCreator: 7,
        },
    });

    await prisma.routineBelongProgram.createMany({
        data: [
            { idProgram: allowedProgram.idProgram, idRoutine: sharedRoutine.idRoutine },
            { idProgram: restrictedProgram.idProgram, idRoutine: sharedRoutine.idRoutine },
            { idProgram: allowedProgram.idProgram, idRoutine: secondRoutine.idRoutine },
        ],
    });

    await prisma.validateRoutine.createMany({
        data: [
            {
                idValdidator: 6,
                idRoutine: sharedRoutine.idRoutine,
                date: new Date("2026-10-03"),
                approved: true,
                observations: "Aprobada para prueba",
            },
            {
                idValdidator: 6,
                idRoutine: secondRoutine.idRoutine,
                date: new Date("2026-10-03"),
                approved: true,
                observations: "Aprobada para prueba 2",
            },
        ],
    });

    await prisma.includesExercise.createMany({
        data: [
            { idRoutine: sharedRoutine.idRoutine, idExercise: lowExercise.idExercise },
            { idRoutine: sharedRoutine.idRoutine, idExercise: mediumExercise.idExercise },
            { idRoutine: sharedRoutine.idRoutine, idExercise: highExercise.idExercise },
            { idRoutine: secondRoutine.idRoutine, idExercise: lowExercise.idExercise },
            { idRoutine: secondRoutine.idRoutine, idExercise: highExercise.idExercise },
        ],
    });

    await prisma.assignedRoutine.createMany({
        data: [
            { idClient: 9, idRoutine: sharedRoutine.idRoutine, state: "Activo" },
            { idClient: 10, idRoutine: sharedRoutine.idRoutine, state: "Activo" },
            { idClient: 14, idRoutine: sharedRoutine.idRoutine, state: "Activo" },
            { idClient: 9, idRoutine: secondRoutine.idRoutine, state: "Activo" },
        ],
    });

    // Sesión de Light (cliente 9) en sharedRoutine: 3/3 = 100% (BAJA=1/1, MEDIA=1/1, ALTA=1/1)
    await prisma.session.create({
        data: {
            idClient: 9,
            idRoutine: sharedRoutine.idRoutine,
            date: new Date("2026-11-01"),
            duration: minutesToUtcTimeDate(45),
            totalRoutineExercises: 3,
            completionRate: 100,
            sessionExercises: {
                create: [
                    { idExercise: lowExercise.idExercise, completed: true },
                    { idExercise: mediumExercise.idExercise, completed: true },
                    { idExercise: highExercise.idExercise, completed: true },
                ],
            },
        },
    });

    // Sesión de Derek (cliente 10) en sharedRoutine: omite highExercise (debe contar como no completado)
    // y marca mediumExercise = false -> 1/3 = 33.33% (BAJA=1/1, MEDIA=0/1, ALTA=0/1)
    await prisma.session.create({
        data: {
            idClient: 10,
            idRoutine: sharedRoutine.idRoutine,
            date: new Date("2026-11-10"),
            duration: minutesToUtcTimeDate(35),
            totalRoutineExercises: 3,
            completionRate: 33.33,
            sessionExercises: {
                create: [
                    { idExercise: lowExercise.idExercise, completed: true },
                    { idExercise: mediumExercise.idExercise, completed: false },
                ],
            },
        },
    });

    // Sesión de Laura (cliente 14, solo en restrictedProgram) en sharedRoutine: 3/3 = 100%
    await prisma.session.create({
        data: {
            idClient: 14,
            idRoutine: sharedRoutine.idRoutine,
            date: new Date("2026-11-15"),
            duration: minutesToUtcTimeDate(50),
            totalRoutineExercises: 3,
            completionRate: 100,
            sessionExercises: {
                create: [
                    { idExercise: lowExercise.idExercise, completed: true },
                    { idExercise: mediumExercise.idExercise, completed: true },
                    { idExercise: highExercise.idExercise, completed: true },
                ],
            },
        },
    });

    // Sesión de Light en secondRoutine: 1/2 = 50%
    await prisma.session.create({
        data: {
            idClient: 9,
            idRoutine: secondRoutine.idRoutine,
            date: new Date("2026-11-20"),
            duration: minutesToUtcTimeDate(30),
            totalRoutineExercises: 2,
            completionRate: 50,
            sessionExercises: {
                create: [
                    { idExercise: lowExercise.idExercise, completed: true },
                    { idExercise: highExercise.idExercise, completed: false },
                ],
            },
        },
    });

    return {
        allowedProgramId: allowedProgram.idProgram,
        restrictedProgramId: restrictedProgram.idProgram,
        lowExerciseId: lowExercise.idExercise,
        mediumExerciseId: mediumExercise.idExercise,
        highExerciseId: highExercise.idExercise,
        sharedRoutineId: sharedRoutine.idRoutine,
        secondRoutineId: secondRoutine.idRoutine,
    };
}

describe("Reporte de desempeño por rutina (GET /api/report/routine-performance)", () => {
    before(async () => {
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
        tokens.client9 = await login(SEED_USERS.client9.email, SEED_USERS.client9.password);
        tokens.client10 = await login(
            SEED_USERS.client10.email,
            SEED_USERS.client10.password,
        );
        tokens.client14 = await login(
            SEED_USERS.client14.email,
            SEED_USERS.client14.password,
        );

        await cleanupTempData();
        fixture = await createFixture();
    });

    after(async () => {
        await cleanupTempData();
        await prisma.$disconnect();
    });

    describe("Autenticación y validación de query", () => {
        test("sin token devuelve 401 AUTHENTICATION_REQUIRED", async () => {
            assertError(
                await request("GET", "/api/report/routine-performance"),
                401,
                "AUTHENTICATION_REQUIRED",
            );
        });

        test("rechaza parámetros inválidos con 400 INVALID_DATA", async () => {
            assertError(
                await request(
                    "GET",
                    "/api/report/routine-performance?dateFrom=2026-12-10&dateTo=2026-01-01",
                    { token: tokens.admin },
                ),
                400,
                "INVALID_DATA",
            );
            assertError(
                await request("GET", "/api/report/routine-performance?routineId=0", {
                    token: tokens.admin,
                }),
                400,
                "INVALID_DATA",
            );
        });
    });

    describe("Permisos por rol", () => {
        test("CLIENT ve solo sus propios datos y no puede consultar otro cliente o rutina ajena", async () => {
            const own = await request(
                "GET",
                `/api/report/routine-performance?routineId=${fixture.sharedRoutineId}`,
                { token: tokens.client9 },
            );
            assert.equal(own.status, 200, JSON.stringify(own.body));
            assert.equal(own.body.routines.length, 1);

            const routine = own.body.routines[0];
            assert.equal(routine.sessions, 1);
            assert.equal(routine.clientCount, 1);
            assert.equal(routine.averageCompletionRate, 100);
            assert.deepEqual(
                routine.clients.map((c: any) => ({
                    clientId: c.clientId,
                    averageCompletionRate: c.averageCompletionRate,
                    differenceFromRoutineAverage: c.differenceFromRoutineAverage,
                    status: c.status,
                })),
                [
                    {
                        clientId: 9,
                        averageCompletionRate: 100,
                        differenceFromRoutineAverage: 0,
                        status: "IGUAL",
                    },
                ],
            );

            assertError(
                await request(
                    "GET",
                    `/api/report/routine-performance?clientId=10`,
                    { token: tokens.client9 },
                ),
                403,
                "SESSION_ACCESS_DENIED",
            );

            // La rutina secundaria solo está asignada a Light (9), no a Derek (10)
            assertError(
                await request(
                    "GET",
                    `/api/report/routine-performance?routineId=${fixture.secondRoutineId}`,
                    { token: tokens.client10 },
                ),
                403,
                "ROUTINE_ACCESS_DENIED",
            );
        });

        test("TRAINER ve solo sus programas y clientes inscritos en ellos", async () => {
            // Entrenador 7 atiende allowedProgram (no restrictedProgram)
            const trainerView = await request(
                "GET",
                `/api/report/routine-performance?routineId=${fixture.sharedRoutineId}`,
                { token: tokens.trainer7 },
            );
            assert.equal(trainerView.status, 200, JSON.stringify(trainerView.body));
            const routine = trainerView.body.routines[0];
            // Solo debe ver el programa permitido en la metadata de la rutina
            assert.deepEqual(
                routine.programs.map((p: any) => p.id),
                [fixture.allowedProgramId],
            );
            // Cliente 14 solo está en restrictedProgram: no debe aparecer para el entrenador 7
            assert.deepEqual(
                routine.clients.map((c: any) => c.clientId),
                [9, 10],
            );
            assert.equal(routine.sessions, 2);
            // 4 completados de 6 planificados (Light 3/3, Derek 1/3) = 66.67%
            assert.equal(routine.averageCompletionRate, 66.67);

            // Sin permiso sobre restrictedProgram -> 403 PROGRAM_ACCESS_DENIED
            assertError(
                await request(
                    "GET",
                    `/api/report/routine-performance?programId=${fixture.restrictedProgramId}`,
                    { token: tokens.trainer7 },
                ),
                403,
                "PROGRAM_ACCESS_DENIED",
            );

            // Entrenador 8 no atiende ningún programa del cliente 9 -> 404 CLIENT_NOT_FOUND
            assertError(
                await request("GET", "/api/report/routine-performance?clientId=9", {
                    token: tokens.trainer8,
                }),
                404,
                "CLIENT_NOT_FOUND",
            );

            // Entrenador 8 tampoco tiene acceso a sharedRoutine -> 403 ROUTINE_ACCESS_DENIED
            assertError(
                await request(
                    "GET",
                    `/api/report/routine-performance?routineId=${fixture.sharedRoutineId}`,
                    { token: tokens.trainer8 },
                ),
                403,
                "ROUTINE_ACCESS_DENIED",
            );
        });

        test("HEAD_TRAINER puede consultar programas donde tiene permiso de validación", async () => {
            // Jefe de sala 6 solo tiene ValidateRoutinePermission en restrictedProgram
            const headView = await request(
                "GET",
                `/api/report/routine-performance?programId=${fixture.restrictedProgramId}`,
                { token: tokens.headTrainer },
            );
            assert.equal(headView.status, 200, JSON.stringify(headView.body));
            assert.equal(headView.body.routines.length, 1);
            assert.deepEqual(
                headView.body.routines[0].clients.map((c: any) => c.clientId),
                [14],
            );
        });

        test("ADMIN ve todos los clientes y devuelve 404 cuando rutina, programa o cliente no existen", async () => {
            const adminView = await request(
                "GET",
                `/api/report/routine-performance?routineId=${fixture.sharedRoutineId}`,
                { token: tokens.admin },
            );
            assert.equal(adminView.status, 200, JSON.stringify(adminView.body));
            const routine = adminView.body.routines[0];
            assert.equal(routine.sessions, 3);
            assert.equal(routine.clientCount, 3);
            // Light 3/3 + Derek 1/3 + Laura 3/3 = 7/9 = 77.78%
            assert.equal(routine.averageCompletionRate, 77.78);

            assertError(
                await request(
                    "GET",
                    "/api/report/routine-performance?routineId=999999",
                    { token: tokens.admin },
                ),
                404,
                "ROUTINE_NOT_FOUND",
            );
            assertError(
                await request(
                    "GET",
                    "/api/report/routine-performance?programId=999999",
                    { token: tokens.admin },
                ),
                404,
                "PROGRAM_NOT_FOUND",
            );
            assertError(
                await request(
                    "GET",
                    "/api/report/routine-performance?clientId=999999",
                    { token: tokens.admin },
                ),
                404,
                "CLIENT_NOT_FOUND",
            );
        });
    });

    describe("Clasificación por intensidad, ejercicios omitidos y filtros", () => {
        test("cuenta ejercicios no reportados en SessionExercise como no completados y compara tasas", async () => {
            // Filtrando por allowedProgramId como ADMIN, solo participan Light (3/3) y Derek (1/3)
            const res = await request(
                "GET",
                `/api/report/routine-performance?programId=${fixture.allowedProgramId}`,
                { token: tokens.admin },
            );
            assert.equal(res.status, 200, JSON.stringify(res.body));
            assert.equal(res.body.summary.totalRoutines, 2);
            assert.equal(res.body.summary.totalSessions, 3);
            assert.equal(res.body.summary.totalClients, 2);

            const shared = res.body.routines.find(
                (r: any) => r.routineId === fixture.sharedRoutineId,
            );
            assert.ok(shared);
            // BAJA: 2/2 (100%), MEDIA: 1/2 (50%), ALTA: 1/2 (50%, highExercise omitido en Derek)
            assert.deepEqual(
                shared.byIntensity.map((row: any) => ({
                    intensity: row.intensity,
                    plannedExecutions: row.plannedExecutions,
                    completedExecutions: row.completedExecutions,
                    completionRate: row.completionRate,
                })),
                [
                    {
                        intensity: "BAJA",
                        plannedExecutions: 2,
                        completedExecutions: 2,
                        completionRate: 100,
                    },
                    {
                        intensity: "MEDIA",
                        plannedExecutions: 2,
                        completedExecutions: 1,
                        completionRate: 50,
                    },
                    {
                        intensity: "ALTA",
                        plannedExecutions: 2,
                        completedExecutions: 1,
                        completionRate: 50,
                    },
                ],
            );

            // Comparación entre sharedRoutine (66.67%) y secondRoutine (50%)
            assert.deepEqual(
                res.body.comparison.map((row: any) => ({
                    routineId: row.routineId,
                    averageCompletionRate: row.averageCompletionRate,
                })),
                [
                    { routineId: fixture.sharedRoutineId, averageCompletionRate: 66.67 },
                    { routineId: fixture.secondRoutineId, averageCompletionRate: 50 },
                ],
            );
        });

        test("dateFrom/dateTo y clientId acotan las sesiones evaluadas", async () => {
            const byDates = await request(
                "GET",
                `/api/report/routine-performance?routineId=${fixture.sharedRoutineId}&programId=${fixture.allowedProgramId}&dateFrom=2026-11-05&dateTo=2026-11-12`,
                { token: tokens.admin },
            );
            assert.equal(byDates.status, 200, JSON.stringify(byDates.body));
            const routine = byDates.body.routines[0];
            assert.equal(routine.sessions, 1);
            assert.deepEqual(
                routine.clients.map((c: any) => c.clientId),
                [10],
            );
            assert.equal(routine.averageCompletionRate, 33.33);

            const byClient = await request(
                "GET",
                `/api/report/routine-performance?programId=${fixture.allowedProgramId}&clientId=9`,
                { token: tokens.admin },
            );
            assert.equal(byClient.status, 200, JSON.stringify(byClient.body));
            assert.equal(byClient.body.summary.totalSessions, 2);
            // Light: shared (3/3) + second (1/2) = 4/5 = 80%
            assert.equal(byClient.body.summary.averageCompletionRate, 80);
        });

        test("cuando una rutina no tiene sesiones en el rango devuelve tasas en null y conserva sus ejercicios clasificados", async () => {
            const emptyRange = await request(
                "GET",
                `/api/report/routine-performance?routineId=${fixture.sharedRoutineId}&dateFrom=2025-01-01&dateTo=2025-01-31`,
                { token: tokens.admin },
            );
            assert.equal(emptyRange.status, 200, JSON.stringify(emptyRange.body));
            assert.equal(emptyRange.body.routines.length, 1);
            const routine = emptyRange.body.routines[0];
            assert.equal(routine.sessions, 0);
            assert.equal(routine.clientCount, 0);
            assert.equal(routine.averageCompletionRate, null);
            assert.deepEqual(routine.clients, []);
            assert.deepEqual(
                routine.byIntensity.map((row: any) => ({
                    intensity: row.intensity,
                    routineExercises: row.routineExercises,
                    completionRate: row.completionRate,
                })),
                [
                    { intensity: "BAJA", routineExercises: 1, completionRate: null },
                    { intensity: "MEDIA", routineExercises: 1, completionRate: null },
                    { intensity: "ALTA", routineExercises: 1, completionRate: null },
                ],
            );
        });

        test("consulta una rutina real del seed con múltiples clientes e intensidades", async () => {
            const seeded = await request(
                "GET",
                "/api/report/routine-performance?routineId=4",
                { token: tokens.admin },
            );
            assert.equal(seeded.status, 200, JSON.stringify(seeded.body));
            assert.equal(seeded.body.routines.length, 1);
            const routine = seeded.body.routines[0];
            assert.equal(routine.routineId, 4);
            assert.equal(routine.exerciseCount, 6);
            assert.ok(routine.sessions >= 8);
            assert.ok(routine.clientCount >= 4);
            assert.deepEqual(
                routine.byIntensity.map((row: any) => row.intensity),
                ["BAJA", "MEDIA", "ALTA"],
            );
            for (let i = 1; i < routine.clients.length; i += 1) {
                assert.ok(
                    routine.clients[i - 1].averageCompletionRate >=
                        routine.clients[i].averageCompletionRate,
                );
            }
        });

        test("ordena cada columna (rutinas, clientes, intensidades y ejercicios) vía query params", async () => {
            const sorted = await request(
                "GET",
                `/api/report/routine-performance?programId=${fixture.allowedProgramId}&sortBy=averageCompletionRate&sortOrder=asc&clientSortBy=clientName&clientSortOrder=asc&intensitySortBy=completionRate&intensitySortOrder=desc&exerciseSortBy=completionRate&exerciseSortOrder=asc`,
                { token: tokens.admin },
            );
            assert.equal(sorted.status, 200, JSON.stringify(sorted.body));
            // Rutinas ascendente por averageCompletionRate: secondRoutine (50%) antes que sharedRoutine (66.67%)
            assert.deepEqual(
                sorted.body.routines.map((r: any) => r.routineId),
                [fixture.secondRoutineId, fixture.sharedRoutineId],
            );
            assert.deepEqual(
                sorted.body.comparison.map((r: any) => r.routineId),
                [fixture.secondRoutineId, fixture.sharedRoutineId],
            );

            const shared = sorted.body.routines[1];
            // Clientes ascendente por nombre: Derek Hale antes que Light Yagami
            assert.deepEqual(
                shared.clients.map((c: any) => c.clientName),
                ["Derek Hale", "Light Yagami"],
            );
            // Intensidades descendente por tasa: BAJA (100%) primero
            assert.equal(shared.byIntensity[0].intensity, "BAJA");

            // Rechaza campos de ordenamiento desconocidos
            assertError(
                await request(
                    "GET",
                    "/api/report/routine-performance?clientSortBy=invalido",
                    { token: tokens.admin },
                ),
                400,
                "INVALID_DATA",
            );
        });
    });
});
