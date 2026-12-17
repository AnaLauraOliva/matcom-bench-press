/**
 * Pruebas unitarias del reporte de desempeño por rutina e intensidad.
 * No requieren base de datos ni backend en marcha.
 *
 * Ejecutar:
 *   npm run test:routine-performance:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type {
    IRoutineAccessCheck,
    IRoutinePerformanceGateway,
} from "../src/application/gateways/reports/routine-performance-gateway.js";
import { GetRoutinePerformanceInteractor } from "../src/application/use-cases/reports/get-routine-performance/get-routine-performance-interactor.js";
import type {
    IRoutinePerformanceFilters,
    IRoutinePerformanceRoutine,
    IRoutinePerformanceSession,
} from "../src/domain/entities/reports/routine-performance.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import { RoutineAccessPolicy } from "../src/domain/policies/routines/routine-access-policy.js";
import {
    SessionPolicy,
    type SessionAccessScope,
} from "../src/domain/policies/sessions/session-policy.js";
import { RoutinePerformanceAnalyzer } from "../src/domain/services/reports/routine-performance-analyzer.js";
import { GetRoutinePerformancePresenter } from "../src/interfaces/presenters/reports/get-routine-performance-presenter.js";
import { routinePerformanceQuerySchema } from "../src/interfaces/validators/reports/routine-performance-schemas.js";

function makeRoutine(
    overrides: Partial<IRoutinePerformanceRoutine> = {},
): IRoutinePerformanceRoutine {
    return {
        id: 4,
        name: "Fuerza avanzada — bloque A",
        programs: [{ id: 4, name: "Fuerza avanzada" }],
        exercises: [
            { id: 15, name: "Curl martillo", intensity: "BAJA" },
            { id: 22, name: "Movilidad de hombros", intensity: "BAJA" },
            { id: 11, name: "Press militar", intensity: "ALTA" },
            { id: 12, name: "Dominadas", intensity: "ALTA" },
        ],
        ...overrides,
    };
}

function makeSession(
    overrides: Partial<IRoutinePerformanceSession> = {},
): IRoutinePerformanceSession {
    return {
        sessionId: 1,
        routineId: 4,
        clientId: 15,
        clientName: "Carlos Rivas",
        exercises: [
            { exerciseId: 15, exerciseName: "Curl martillo", intensity: "BAJA", completed: true },
            { exerciseId: 22, exerciseName: "Movilidad de hombros", intensity: "BAJA", completed: true },
            { exerciseId: 11, exerciseName: "Press militar", intensity: "ALTA", completed: true },
            { exerciseId: 12, exerciseName: "Dominadas", intensity: "ALTA", completed: false },
        ],
        ...overrides,
    };
}

class StubRoutinePerformanceGateway implements IRoutinePerformanceGateway {
    programExistsResult = true;
    hasProgramAccessResult = true;
    routineAccessResult: IRoutineAccessCheck = {
        exists: true,
        facts: {
            isAssigned: true,
            hasGenerationPermission: true,
            hasValidationPermission: true,
            hasValidationPermissionInAllPrograms: true,
        },
    };
    clientExistsResult = true;
    routinesResult: readonly IRoutinePerformanceRoutine[] = [];
    sessionsResult: readonly IRoutinePerformanceSession[] = [];
    capturedRoutineFilters: IRoutinePerformanceFilters | undefined;
    capturedSessionFilters: IRoutinePerformanceFilters | undefined;
    capturedScope: SessionAccessScope | undefined;

    async programExists(): Promise<boolean> {
        return this.programExistsResult;
    }

    async hasProgramAccess(): Promise<boolean> {
        return this.hasProgramAccessResult;
    }

    async checkRoutineAccess(): Promise<IRoutineAccessCheck> {
        return this.routineAccessResult;
    }

    async clientExistsInScope(): Promise<boolean> {
        return this.clientExistsResult;
    }

    async findRoutines(
        scope: SessionAccessScope,
        filters: IRoutinePerformanceFilters,
    ): Promise<readonly IRoutinePerformanceRoutine[]> {
        this.capturedScope = scope;
        this.capturedRoutineFilters = filters;
        return this.routinesResult;
    }

    async findSessions(
        _scope: SessionAccessScope,
        _routineIds: readonly number[],
        filters: IRoutinePerformanceFilters,
    ): Promise<readonly IRoutinePerformanceSession[]> {
        this.capturedSessionFilters = filters;
        return this.sessionsResult;
    }
}

describe("RoutinePerformanceAnalyzer", () => {
    const analyzer = new RoutinePerformanceAnalyzer();

    test("clasifica ejercicios por intensidad y calcula tasas de finalización y comparación por cliente", () => {
        const routine = makeRoutine();
        const sessions: readonly IRoutinePerformanceSession[] = [
            // Carlos: 4/4 (100%) -> BAJA 2/2, ALTA 2/2
            makeSession({
                sessionId: 1,
                clientId: 15,
                clientName: "Carlos Rivas",
                exercises: [
                    { exerciseId: 15, exerciseName: "Curl martillo", intensity: "BAJA", completed: true },
                    { exerciseId: 22, exerciseName: "Movilidad de hombros", intensity: "BAJA", completed: true },
                    { exerciseId: 11, exerciseName: "Press militar", intensity: "ALTA", completed: true },
                    { exerciseId: 12, exerciseName: "Dominadas", intensity: "ALTA", completed: true },
                ],
            }),
            // Mariana: 3/4 (75%) -> BAJA 2/2, ALTA 1/2
            makeSession({
                sessionId: 2,
                clientId: 16,
                clientName: "Mariana Pérez",
                exercises: [
                    { exerciseId: 15, exerciseName: "Curl martillo", intensity: "BAJA", completed: true },
                    { exerciseId: 22, exerciseName: "Movilidad de hombros", intensity: "BAJA", completed: true },
                    { exerciseId: 11, exerciseName: "Press militar", intensity: "ALTA", completed: true },
                    { exerciseId: 12, exerciseName: "Dominadas", intensity: "ALTA", completed: false },
                ],
            }),
            // Diego: 2/4 (50%) -> BAJA 1/2, ALTA 1/2
            makeSession({
                sessionId: 3,
                clientId: 17,
                clientName: "Diego Fuentes",
                exercises: [
                    { exerciseId: 15, exerciseName: "Curl martillo", intensity: "BAJA", completed: false },
                    { exerciseId: 22, exerciseName: "Movilidad de hombros", intensity: "BAJA", completed: true },
                    { exerciseId: 11, exerciseName: "Press militar", intensity: "ALTA", completed: false },
                    { exerciseId: 12, exerciseName: "Dominadas", intensity: "ALTA", completed: true },
                ],
            }),
        ];

        const report = analyzer.analyze([routine], sessions);

        assert.equal(report.summary.totalRoutines, 1);
        assert.equal(report.summary.totalSessions, 3);
        assert.equal(report.summary.totalClients, 3);
        // 9 completados de 12 planificados = 75%
        assert.equal(report.summary.averageCompletionRate, 75);

        const item = report.routines[0];
        assert.ok(item);
        assert.equal(item.routineId, 4);
        assert.equal(item.sessions, 3);
        assert.equal(item.clientCount, 3);
        assert.equal(item.exerciseCount, 4);
        assert.equal(item.plannedExercises, 12);
        assert.equal(item.completedExercises, 9);
        assert.equal(item.averageCompletionRate, 75);

        // Intensidades siempre en orden BAJA, MEDIA, ALTA
        assert.deepEqual(
            item.byIntensity.map((row) => ({
                intensity: row.intensity,
                level: row.level,
                routineExercises: row.routineExercises,
                plannedExecutions: row.plannedExecutions,
                completedExecutions: row.completedExecutions,
                completionRate: row.completionRate,
            })),
            [
                {
                    intensity: "BAJA",
                    level: 1,
                    routineExercises: 2,
                    plannedExecutions: 6,
                    completedExecutions: 5,
                    completionRate: 83.33,
                },
                {
                    intensity: "MEDIA",
                    level: 2,
                    routineExercises: 0,
                    plannedExecutions: 0,
                    completedExecutions: 0,
                    completionRate: null,
                },
                {
                    intensity: "ALTA",
                    level: 3,
                    routineExercises: 2,
                    plannedExecutions: 6,
                    completedExecutions: 4,
                    completionRate: 66.67,
                },
            ],
        );

        // Desglose por ejercicio dentro de BAJA
        assert.deepEqual(item.byIntensity[0]?.exercises, [
            {
                exerciseId: 15,
                exerciseName: "Curl martillo",
                plannedExecutions: 3,
                completedExecutions: 2,
                completionRate: 66.67,
            },
            {
                exerciseId: 22,
                exerciseName: "Movilidad de hombros",
                plannedExecutions: 3,
                completedExecutions: 3,
                completionRate: 100,
            },
        ]);

        // Clientes ordenados descendentemente y comparados contra 75%
        assert.deepEqual(
            item.clients.map((client) => ({
                clientId: client.clientId,
                averageCompletionRate: client.averageCompletionRate,
                differenceFromRoutineAverage: client.differenceFromRoutineAverage,
                status: client.status,
            })),
            [
                {
                    clientId: 15,
                    averageCompletionRate: 100,
                    differenceFromRoutineAverage: 25,
                    status: "POR_ENCIMA",
                },
                {
                    clientId: 16,
                    averageCompletionRate: 75,
                    differenceFromRoutineAverage: 0,
                    status: "IGUAL",
                },
                {
                    clientId: 17,
                    averageCompletionRate: 50,
                    differenceFromRoutineAverage: -25,
                    status: "POR_DEBAJO",
                },
            ],
        );
        assert.equal(Object.is(item.clients[1]?.differenceFromRoutineAverage, 0), true);
        assert.equal(item.clients[0]?.byIntensity[0]?.completionRate, 100);
        assert.equal(item.clients[2]?.byIntensity[2]?.completionRate, 50);
    });

    test("ordena comparison por tasa descendente dejando rutinas sin sesiones al final", () => {
        const r1 = makeRoutine({ id: 1, name: "Rutina Media" });
        const r2 = makeRoutine({ id: 2, name: "Rutina Alta" });
        const r3 = makeRoutine({ id: 3, name: "Rutina Sin Sesiones" });

        const sessions: readonly IRoutinePerformanceSession[] = [
            makeSession({
                sessionId: 1,
                routineId: 1,
                clientId: 9,
                exercises: [
                    { exerciseId: 15, exerciseName: "Curl martillo", intensity: "BAJA", completed: true },
                    { exerciseId: 22, exerciseName: "Movilidad de hombros", intensity: "BAJA", completed: false },
                ],
            }),
            makeSession({
                sessionId: 2,
                routineId: 2,
                clientId: 9,
                exercises: [
                    { exerciseId: 15, exerciseName: "Curl martillo", intensity: "BAJA", completed: true },
                    { exerciseId: 22, exerciseName: "Movilidad de hombros", intensity: "BAJA", completed: true },
                ],
            }),
        ];

        const report = analyzer.analyze([r1, r2, r3], sessions);

        assert.deepEqual(
            report.comparison.map((row) => ({
                routineId: row.routineId,
                averageCompletionRate: row.averageCompletionRate,
            })),
            [
                { routineId: 2, averageCompletionRate: 100 },
                { routineId: 1, averageCompletionRate: 50 },
                { routineId: 3, averageCompletionRate: null },
            ],
        );

        const emptyRoutine = report.routines.find((row) => row.routineId === 3);
        assert.ok(emptyRoutine);
        assert.equal(emptyRoutine.sessions, 0);
        assert.equal(emptyRoutine.clientCount, 0);
        assert.equal(emptyRoutine.averageCompletionRate, null);
        assert.deepEqual(emptyRoutine.clients, []);
        assert.equal(emptyRoutine.byIntensity[0]?.routineExercises, 2);
        assert.equal(emptyRoutine.byIntensity[0]?.completionRate, null);
        // totalClients no duplica al mismo cliente entre rutinas
        assert.equal(report.summary.totalClients, 1);
    });

    test("ordena rutinas/comparison, clientes, intensidades y ejercicios por cualquier columna", () => {
        const r1 = makeRoutine({ id: 1, name: "Zeta" });
        const r2 = makeRoutine({ id: 2, name: "Alfa" });
        const r3 = makeRoutine({ id: 3, name: "Sin Sesiones" });

        const sessions: readonly IRoutinePerformanceSession[] = [
            // Rutina 1: Carlos 4/4 (100%), Mariana 2/4 (50%)
            makeSession({
                sessionId: 1,
                routineId: 1,
                clientId: 15,
                clientName: "Carlos Rivas",
                exercises: [
                    { exerciseId: 15, exerciseName: "Curl martillo", intensity: "BAJA", completed: true },
                    { exerciseId: 22, exerciseName: "Movilidad de hombros", intensity: "BAJA", completed: true },
                    { exerciseId: 11, exerciseName: "Press militar", intensity: "ALTA", completed: true },
                    { exerciseId: 12, exerciseName: "Dominadas", intensity: "ALTA", completed: true },
                ],
            }),
            makeSession({
                sessionId: 2,
                routineId: 1,
                clientId: 16,
                clientName: "Mariana Pérez",
                exercises: [
                    { exerciseId: 15, exerciseName: "Curl martillo", intensity: "BAJA", completed: false },
                    { exerciseId: 22, exerciseName: "Movilidad de hombros", intensity: "BAJA", completed: true },
                    { exerciseId: 11, exerciseName: "Press militar", intensity: "ALTA", completed: true },
                    { exerciseId: 12, exerciseName: "Dominadas", intensity: "ALTA", completed: false },
                ],
            }),
            // Rutina 2: 1/4 (25%)
            makeSession({
                sessionId: 3,
                routineId: 2,
                clientId: 17,
                clientName: "Diego Fuentes",
                exercises: [
                    { exerciseId: 15, exerciseName: "Curl martillo", intensity: "BAJA", completed: false },
                    { exerciseId: 22, exerciseName: "Movilidad de hombros", intensity: "BAJA", completed: false },
                    { exerciseId: 11, exerciseName: "Press militar", intensity: "ALTA", completed: true },
                    { exerciseId: 12, exerciseName: "Dominadas", intensity: "ALTA", completed: false },
                ],
            }),
        ];

        // Ordenar rutinas por averageCompletionRate asc (null al final!)
        const byRateAsc = analyzer.analyze([r1, r2, r3], sessions, {
            sortBy: "averageCompletionRate",
            sortOrder: "asc",
        });
        assert.deepEqual(
            byRateAsc.routines.map((r) => r.routineId),
            [2, 1, 3],
        );
        assert.deepEqual(
            byRateAsc.comparison.map((r) => r.routineId),
            [2, 1, 3],
        );

        // Ordenar por routineName asc + clientSortBy=clientName asc + intensitySortBy=completionRate asc + exerciseSortBy=completionRate asc
        const multi = analyzer.analyze([r1, r2], sessions, {
            sortBy: "routineName",
            sortOrder: "asc",
            clientSortBy: "clientName",
            clientSortOrder: "desc",
            intensitySortBy: "completionRate",
            intensitySortOrder: "asc",
            exerciseSortBy: "completionRate",
            exerciseSortOrder: "asc",
        });
        assert.deepEqual(
            multi.routines.map((r) => r.routineName),
            ["Alfa", "Zeta"],
        );
        const zeta = multi.routines[1]!;
        assert.deepEqual(
            zeta.clients.map((c) => c.clientName),
            ["Mariana Pérez", "Carlos Rivas"],
        );
        // En Zeta: BAJA=75%, ALTA=75%, MEDIA=null (null siempre al final)
        assert.deepEqual(
            zeta.byIntensity.map((i) => i.intensity),
            ["BAJA", "ALTA", "MEDIA"],
        );
        // En Zeta BAJA: Curl martillo 50%, Movilidad 100%
        assert.deepEqual(
            zeta.byIntensity[0]?.exercises.map((e) => ({
                name: e.exerciseName,
                rate: e.completionRate,
            })),
            [
                { name: "Curl martillo", rate: 50 },
                { name: "Movilidad de hombros", rate: 100 },
            ],
        );

        // Ordenar clientes por lowCompletionRate desc
        const byClientLow = analyzer.analyze([r1], sessions, {
            clientSortBy: "lowCompletionRate",
            clientSortOrder: "asc",
        });
        assert.deepEqual(
            byClientLow.routines[0]?.clients.map((c) => c.clientName),
            ["Mariana Pérez", "Carlos Rivas"],
        );
    });
});

describe("GetRoutinePerformanceInteractor", () => {
    const routinePolicy = new RoutineAccessPolicy();
    const sessionPolicy = new SessionPolicy();
    const analyzer = new RoutinePerformanceAnalyzer();

    function makeInteractor(gateway: StubRoutinePerformanceGateway) {
        return new GetRoutinePerformanceInteractor(
            gateway,
            sessionPolicy,
            routinePolicy,
            analyzer,
        );
    }

    const clientActor: IUserActor = { idUser: 9, role: "CLIENT" };
    const trainerActor: IUserActor = { idUser: 7, role: "TRAINER" };
    const adminActor: IUserActor = { idUser: 1, role: "ADMIN" };

    test("CLIENT no puede consultar otro clientId (403 SESSION_ACCESS_DENIED)", async () => {
        const gateway = new StubRoutinePerformanceGateway();
        const presenter = new GetRoutinePerformancePresenter();

        await makeInteractor(gateway).execute(
            { actor: clientActor, filters: { clientId: 10 } },
            presenter,
        );

        const vm = presenter.getViewModel();
        assert.equal(vm.status, 403);
        assert.equal((vm.body as { error: { code: string } }).error.code, "SESSION_ACCESS_DENIED");
    });

    test("CLIENT fuerza su propio idUser como filtro y alcance", async () => {
        const gateway = new StubRoutinePerformanceGateway();
        gateway.routinesResult = [makeRoutine({ id: 1 })];
        gateway.sessionsResult = [makeSession({ routineId: 1, clientId: 9 })];
        const presenter = new GetRoutinePerformancePresenter();

        await makeInteractor(gateway).execute(
            { actor: clientActor, filters: {} },
            presenter,
        );

        const vm = presenter.getViewModel();
        assert.equal(vm.status, 200);
        assert.deepEqual(gateway.capturedScope, { kind: "client", idClient: 9 });
        assert.equal(gateway.capturedRoutineFilters?.clientId, 9);
        assert.equal(gateway.capturedSessionFilters?.clientId, 9);
    });

    test("TRAINER recibe 404 si programId no existe y 403 si no atiende el programa", async () => {
        const missingGateway = new StubRoutinePerformanceGateway();
        missingGateway.programExistsResult = false;
        const p1 = new GetRoutinePerformancePresenter();
        await makeInteractor(missingGateway).execute(
            { actor: trainerActor, filters: { programId: 99 } },
            p1,
        );
        assert.equal(p1.getViewModel().status, 404);
        assert.equal(
            (p1.getViewModel().body as { error: { code: string } }).error.code,
            "PROGRAM_NOT_FOUND",
        );

        const deniedGateway = new StubRoutinePerformanceGateway();
        deniedGateway.programExistsResult = true;
        deniedGateway.hasProgramAccessResult = false;
        const p2 = new GetRoutinePerformancePresenter();
        await makeInteractor(deniedGateway).execute(
            { actor: trainerActor, filters: { programId: 1 } },
            p2,
        );
        assert.equal(p2.getViewModel().status, 403);
        assert.equal(
            (p2.getViewModel().body as { error: { code: string } }).error.code,
            "PROGRAM_ACCESS_DENIED",
        );
    });

    test("devuelve 404 ROUTINE_NOT_FOUND o 403 ROUTINE_ACCESS_DENIED según acceso a la rutina", async () => {
        const missingGateway = new StubRoutinePerformanceGateway();
        missingGateway.routineAccessResult = {
            exists: false,
            facts: {
                isAssigned: false,
                hasGenerationPermission: false,
                hasValidationPermission: false,
                hasValidationPermissionInAllPrograms: false,
            },
        };
        const p1 = new GetRoutinePerformancePresenter();
        await makeInteractor(missingGateway).execute(
            { actor: adminActor, filters: { routineId: 999 } },
            p1,
        );
        assert.equal(p1.getViewModel().status, 404);
        assert.equal(
            (p1.getViewModel().body as { error: { code: string } }).error.code,
            "ROUTINE_NOT_FOUND",
        );

        const deniedGateway = new StubRoutinePerformanceGateway();
        deniedGateway.routineAccessResult = {
            exists: true,
            facts: {
                isAssigned: false,
                hasGenerationPermission: false,
                hasValidationPermission: false,
                hasValidationPermissionInAllPrograms: false,
            },
        };
        const p2 = new GetRoutinePerformancePresenter();
        await makeInteractor(deniedGateway).execute(
            { actor: trainerActor, filters: { routineId: 4 } },
            p2,
        );
        assert.equal(p2.getViewModel().status, 403);
        assert.equal(
            (p2.getViewModel().body as { error: { code: string } }).error.code,
            "ROUTINE_ACCESS_DENIED",
        );
    });

    test("devuelve 404 CLIENT_NOT_FOUND si el cliente no existe dentro del alcance", async () => {
        const gateway = new StubRoutinePerformanceGateway();
        gateway.clientExistsResult = false;
        const presenter = new GetRoutinePerformancePresenter();

        await makeInteractor(gateway).execute(
            { actor: trainerActor, filters: { clientId: 9 } },
            presenter,
        );

        assert.equal(presenter.getViewModel().status, 404);
        assert.equal(
            (presenter.getViewModel().body as { error: { code: string } }).error.code,
            "CLIENT_NOT_FOUND",
        );
    });
});

describe("routinePerformanceQuerySchema", () => {
    test("acepta filtros opcionales válidos y rechaza rango de fechas invertido", () => {
        const okEmpty = routinePerformanceQuerySchema.safeParse({});
        assert.equal(okEmpty.success, true);

        const okFull = routinePerformanceQuerySchema.safeParse({
            routineId: "4",
            programId: "4",
            clientId: "15",
            dateFrom: "2026-09-01",
            dateTo: "2026-12-31",
            sortBy: "averageCompletionRate",
            sortOrder: "asc",
            clientSortBy: "clientName",
            clientSortOrder: "asc",
            intensitySortBy: "completionRate",
            intensitySortOrder: "desc",
            exerciseSortBy: "completionRate",
            exerciseSortOrder: "asc",
        });
        assert.equal(okFull.success, true);

        const badSort = routinePerformanceQuerySchema.safeParse({
            sortBy: "columnaInventada",
        });
        assert.equal(badSort.success, false);

        const badDates = routinePerformanceQuerySchema.safeParse({
            dateFrom: "2026-12-10",
            dateTo: "2026-01-01",
        });
        assert.equal(badDates.success, false);

        const badId = routinePerformanceQuerySchema.safeParse({ routineId: "0" });
        assert.equal(badId.success, false);
    });
});
