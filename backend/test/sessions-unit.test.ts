/**
 * Pruebas unitarias del módulo de registro y consulta de sesiones de entrenamiento.
 * No requiere base de datos ni servidor HTTP.
 *
 * Ejecutar:
 *   npm run test:sessions:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/shared/application-errors.js";
import type { IAssignableClientGateway } from "../src/application/gateways/assignments/assignable-client-gateway.js";
import type {
    AssignRoutineResult,
    ChangeAssignmentStateResult,
    IRoutineAssignmentGateway,
} from "../src/application/gateways/assignments/routine-assignment-gateway.js";
import type {
    IListPendingRoutinesPage,
    IListRoutinesPage,
    INewRoutineData,
    IRoutineEditState,
    IRoutineGateway,
    IRoutineValidationHistoryPage,
    IRoutineWithAccess,
} from "../src/application/gateways/routines/routine-gateway.js";
import type {
    INewTrainingSessionData,
    ISessionFilters,
    ISessionPage,
    ISessionWithAccess,
    ITrainingSessionGateway,
} from "../src/application/gateways/sessions/training-session-gateway.js";
import { RoutineAccessChecker } from "../src/application/services/routines/routine-access-checker.js";
import type {
    IGetSessionOutputBoundary,
    IGetSessionResponse,
} from "../src/application/use-cases/sessions/get-session/get-session-boundaries.js";
import { GetSessionInteractor } from "../src/application/use-cases/sessions/get-session/get-session-interactor.js";
import type {
    IListSessionsOutputBoundary,
    IListSessionsResponse,
} from "../src/application/use-cases/sessions/list-sessions/list-sessions-boundaries.js";
import { ListSessionsInteractor } from "../src/application/use-cases/sessions/list-sessions/list-sessions-interactor.js";
import type {
    IRegisterSessionOutputBoundary,
    IRegisterSessionResponse,
} from "../src/application/use-cases/sessions/register-session/register-session-boundaries.js";
import { RegisterSessionInteractor } from "../src/application/use-cases/sessions/register-session/register-session-interactor.js";
import type { IAssignableClient } from "../src/domain/entities/assignments/assignable-client.js";
import type { AssignmentState } from "../src/domain/entities/assignments/assignment-state.js";
import type { IRoutineAssignment } from "../src/domain/entities/assignments/routine-assignment.js";
import type { IProgramGenerationTarget } from "../src/domain/entities/routines/routine-generation.js";
import type { IRoutineSummary } from "../src/domain/entities/routines/routine-summary.js";
import type { IRegisterRoutineValidationResult } from "../src/domain/entities/validation/routine-validation-result.js";
import {
    calculateCompletionRate,
    MAX_SESSION_EXERCISE_NOTES_LENGTH,
    minutesToUtcTimeDate,
    normalizeOptionalText,
    todayUtcDate,
    utcTimeDateToMinutes,
    type ITrainingSession,
} from "../src/domain/entities/sessions/training-session.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import { RoutineAccessPolicy } from "../src/domain/policies/routines/routine-access-policy.js";
import { SessionPolicy } from "../src/domain/policies/sessions/session-policy.js";
import type { ITrainingSessionDataSource } from "../src/interfaces/data-sources/sessions/training-session-data-source.js";
import { TrainingSessionGatewayImpl } from "../src/interfaces/gateways/sessions/training-session-gateway-impl.js";
import {
    listSessionsQuerySchema,
    registerSessionBodySchema,
    sessionIdParamsSchema,
} from "../src/interfaces/validators/sessions/session-schemas.js";

const client9: IUserActor = { idUser: 9, role: "CLIENT" };
const client10: IUserActor = { idUser: 10, role: "CLIENT" };
const trainer7: IUserActor = { idUser: 7, role: "TRAINER" };
const headTrainer6: IUserActor = { idUser: 6, role: "HEAD_TRAINER" };
const admin1: IUserActor = { idUser: 1, role: "ADMIN" };

function sampleRoutine(
    id = 1,
    status: "Pendiente" | "Aprobada" | "Rechazada" = "Aprobada",
): IRoutineSummary {
    return {
        id,
        name: `Rutina ${id}`,
        date: new Date("2026-10-10T00:00:00.000Z"),
        idCreator: 6,
        creatorName: "Satoru Gojo",
        parameters: {
            strength: 1,
            cardio: 0,
            flexibility: 0,
            exercisesNumber: 5,
        },
        programNames: ["Hipertrofia inicial"],
        assignedClientsCount: 1,
        automaticGeneration: true,
        isDeleted: false,
        creatorSpecialty: "Fuerza",
        validation: {
            status,
            date: status === "Pendiente" ? null : new Date("2026-10-12T00:00:00.000Z"),
            validatorId: status === "Pendiente" ? null : 6,
            validatorName: status === "Pendiente" ? null : "Satoru Gojo",
            observations: status === "Pendiente" ? null : "Aprobada",
        },
    };
}

function sampleSession(overrides: Partial<ITrainingSession> = {}): ITrainingSession {
    return {
        id: 1,
        clientId: 9,
        clientName: "Light Yagami",
        routineId: 1,
        routineName: "Fuerza cuerpo completo",
        programs: [{ id: 1, name: "Hipertrofia inicial" }],
        date: new Date("2026-10-15T00:00:00.000Z"),
        durationMinutes: 60,
        observations: "Buena sesión",
        exercises: [
            { exerciseId: 1, exerciseName: "Press de banca", completed: true, notes: "Bien" },
            { exerciseId: 2, exerciseName: "Sentadilla", completed: true, notes: null },
            { exerciseId: 3, exerciseName: "Remo con mancuerna", completed: true, notes: null },
            { exerciseId: 4, exerciseName: "Curl de bíceps", completed: false, notes: "Fatiga" },
        ],
        executedExercisesCount: 4,
        completedExercisesCount: 3,
        totalRoutineExercises: 5,
        completionRate: 60,
        ...overrides,
    };
}

function captureOutput<T>() {
    let success: T | undefined;
    let failure: ApplicationError | undefined;
    const output = {
        presentSuccess(response: T) {
            success = response;
        },
        presentFailure(error: ApplicationError) {
            failure = error;
        },
    };
    return {
        output,
        getSuccess: () => success,
        getFailure: () => failure,
    };
}

function makeFakeClients(
    client: IAssignableClient | null = { id: 9, isActive: true },
): IAssignableClientGateway {
    return {
        async findById() {
            return client;
        },
    };
}

function makeFakeRoutineGateway(options: {
    routine?: IRoutineSummary | null;
    isAssigned?: boolean;
} = {}): IRoutineGateway {
    const routine = options.routine === undefined ? sampleRoutine(1, "Aprobada") : options.routine;
    const isAssigned = options.isAssigned ?? true;
    return {
        async findManyByScope(): Promise<IListRoutinesPage> {
            return { routines: [], total: 0 };
        },
        async findManyByProgram(): Promise<IListRoutinesPage> {
            return { routines: [], total: 0 };
        },
        async findPendingByValidationPermission(): Promise<IListPendingRoutinesPage> {
            return { routines: [], total: 0 };
        },
        async findByIdWithAccess(): Promise<IRoutineWithAccess | null> {
            if (!routine) return null;
            return {
                routine,
                facts: {
                    isAssigned,
                    hasGenerationPermission: false,
                    hasValidationPermission: false,
                    hasValidationPermissionInAllPrograms: false,
                },
            };
        },
        async registerRoutineValidation(): Promise<IRegisterRoutineValidationResult> {
            throw new Error("not used");
        },
        async findValidationHistory(): Promise<IRoutineValidationHistoryPage> {
            return { entries: [], total: 0 };
        },
        hasValidationAction(): Promise<boolean> {
            return Promise.resolve(false);
        },
        markModifiedRoutineAsPending(): Promise<void> {
            return Promise.resolve();
        },
        async findProgramsForGeneration(): Promise<readonly IProgramGenerationTarget[]> {
            return [];
        },
        async findByIdForEdit(): Promise<IRoutineEditState | null> {
            return null;
        },
        async create(_data: INewRoutineData): Promise<IRoutineSummary> {
            throw new Error("not used");
        },
        async update(): Promise<IRoutineSummary> {
            throw new Error("not used");
        },
        async hasActiveAssignment(): Promise<boolean> {
            return false;
        },
        async deactivateById(): Promise<void> {},
        async deleteById(): Promise<void> {},
        listRoutineIds(): Promise<readonly number[]> {
            return Promise.resolve([]);
        },
    };
}

function makeFakeAssignments(
    assignment: IRoutineAssignment | null = {
        routineId: 1,
        clientId: 9,
        state: "Activo",
    },
): IRoutineAssignmentGateway {
    return {
        async exists() {
            return assignment !== null;
        },
        async assign(): Promise<AssignRoutineResult> {
            return "assigned";
        },
        async findOne() {
            return assignment;
        },
        async findByClient() {
            return assignment ? [assignment] : [];
        },
        async changeState(): Promise<ChangeAssignmentStateResult> {
            return "updated";
        },
    };
}

function makeFakeSessionGateway(options: {
    routineExerciseIds?: readonly number[];
    listPage?: ISessionPage;
    byId?: ISessionWithAccess | null;
    onCreate?: (data: INewTrainingSessionData) => void;
} = {}): ITrainingSessionGateway {
    const routineExerciseIds = options.routineExerciseIds ?? [1, 2, 3, 4, 7];
    return {
        async getRoutineExerciseIds() {
            return routineExerciseIds;
        },
        async create(data: INewTrainingSessionData): Promise<ITrainingSession> {
            options.onCreate?.(data);
            const exercises = data.exercises.map((item) => ({
                exerciseId: item.exerciseId,
                exerciseName: `Ejercicio ${item.exerciseId}`,
                completed: item.completed,
                notes: item.notes,
            }));
            return sampleSession({
                id: 99,
                clientId: data.clientId,
                routineId: data.routineId,
                date: data.date,
                durationMinutes: data.durationMinutes,
                observations: data.observations,
                exercises,
                executedExercisesCount: exercises.length,
                completedExercisesCount: exercises.filter((e) => e.completed).length,
                totalRoutineExercises: data.totalRoutineExercises,
                completionRate: data.completionRate,
            });
        },
        async findManyByScope(): Promise<ISessionPage> {
            return options.listPage ?? { items: [], total: 0 };
        },
        async findByIdWithAccess(): Promise<ISessionWithAccess | null> {
            return options.byId === undefined
                ? {
                      session: sampleSession(),
                      hasGenerationPermission: false,
                      hasValidationPermission: false,
                  }
                : options.byId;
        },
    };
}

describe("Domain helpers & SessionPolicy", () => {
    test("calculateCompletionRate calcula porcentajes con hasta 2 decimales", () => {
        assert.equal(calculateCompletionRate(0, 5), 0);
        assert.equal(calculateCompletionRate(3, 5), 60);
        assert.equal(calculateCompletionRate(2, 3), 66.67);
        assert.equal(calculateCompletionRate(5, 5), 100);
        assert.equal(calculateCompletionRate(4, 0), 0);
        assert.equal(calculateCompletionRate(10, 5), 100);
    });

    test("normalizeOptionalText y conversión de duración TIME <-> minutos", () => {
        assert.equal(normalizeOptionalText(undefined), null);
        assert.equal(normalizeOptionalText(null), null);
        assert.equal(normalizeOptionalText("   "), null);
        assert.equal(normalizeOptionalText("  nota  "), "nota");

        for (const mins of [1, 45, 75, 120, 1439]) {
            assert.equal(utcTimeDateToMinutes(minutesToUtcTimeDate(mins)), mins);
        }
    });

    test("SessionPolicy controla creación y alcance de visibilidad por rol", () => {
        const policy = new SessionPolicy();
        assert.equal(policy.canCreate("CLIENT"), true);
        assert.equal(policy.canCreate("ADMIN"), false);
        assert.equal(policy.canCreate("TRAINER"), false);
        assert.equal(policy.canCreate("HEAD_TRAINER"), false);

        assert.equal(policy.canFilterByClient(client9, 9), true);
        assert.equal(policy.canFilterByClient(client9, 10), false);
        assert.equal(policy.canFilterByClient(trainer7, 9), true);

        assert.deepEqual(policy.scopeFor(admin1), { kind: "all" });
        assert.deepEqual(policy.scopeFor(client9), { kind: "client", idClient: 9 });
        assert.deepEqual(policy.scopeFor(trainer7), {
            kind: "programs",
            idTrainer: 7,
            includeValidation: false,
        });
        assert.deepEqual(policy.scopeFor(headTrainer6), {
            kind: "programs",
            idTrainer: 6,
            includeValidation: true,
        });

        assert.equal(
            policy.canView(trainer7, {
                clientId: 9,
                hasGenerationPermission: false,
                hasValidationPermission: true,
            }),
            false,
        );
        assert.equal(
            policy.canView(headTrainer6, {
                clientId: 9,
                hasGenerationPermission: false,
                hasValidationPermission: true,
            }),
            true,
        );
    });

    test("SessionPolicy.validateConsistency detecta inconsistencias", () => {
        const policy = new SessionPolicy();
        const today = new Date("2026-12-11T00:00:00.000Z");

        assert.deepEqual(
            policy.validateConsistency({
                date: new Date("2026-12-11T00:00:00.000Z"),
                today,
                durationMinutes: 45,
                exercises: [
                    { exerciseId: 1, completed: true, notes: "Buena forma" },
                    { exerciseId: 2, completed: false, notes: null },
                ],
                routineExerciseIds: [1, 2, 3],
            }),
            [],
        );

        const futureProblems = policy.validateConsistency({
            date: new Date("2026-12-12T00:00:00.000Z"),
            today,
            durationMinutes: 45,
            exercises: [{ exerciseId: 1, completed: true }],
            routineExerciseIds: [1, 2],
        });
        assert.ok(futureProblems.some((p) => p.includes("futura")));

        const invalidProblems = policy.validateConsistency({
            date: today,
            today,
            durationMinutes: 0,
            exercises: [
                { exerciseId: 1, completed: true, notes: "x".repeat(MAX_SESSION_EXERCISE_NOTES_LENGTH + 1) },
                { exerciseId: 99, completed: false },
                { exerciseId: 1, completed: false },
            ],
            routineExerciseIds: [1, 2],
        });
        assert.ok(invalidProblems.length >= 4);
    });
});

describe("Zod schemas de sesiones", () => {
    test("registerSessionBodySchema valida cuerpo con notas por ejercicio y rechaza duplicados/vacío", () => {
        const valid = registerSessionBodySchema.safeParse({
            routineId: 1,
            date: "2026-10-15",
            durationMinutes: 45,
            observations: "  Buen ritmo  ",
            exercises: [
                { exerciseId: 1, completed: true, notes: "Carga correcta" },
                { exerciseId: 2, completed: false, notes: null },
            ],
        });
        assert.equal(valid.success, true);

        const duplicated = registerSessionBodySchema.safeParse({
            routineId: 1,
            durationMinutes: 45,
            exercises: [
                { exerciseId: 1, completed: true },
                { exerciseId: 1, completed: false },
            ],
        });
        assert.equal(duplicated.success, false);

        const emptyExecuted = registerSessionBodySchema.safeParse({
            routineId: 1,
            durationMinutes: 45,
            exercises: [],
        });
        assert.equal(emptyExecuted.success, false);
    });

    test("listSessionsQuerySchema valida rango de fechas y paginación", () => {
        const ok = listSessionsQuerySchema.safeParse({
            routineId: "1",
            dateFrom: "2026-10-01",
            dateTo: "2026-10-31",
        });
        assert.equal(ok.success, true);
        if (ok.success) {
            assert.equal(ok.data.page, 1);
            assert.equal(ok.data.limit, 20);
        }

        const badRange = listSessionsQuerySchema.safeParse({
            dateFrom: "2026-10-31",
            dateTo: "2026-10-01",
        });
        assert.equal(badRange.success, false);

        assert.equal(sessionIdParamsSchema.safeParse({ id: "0" }).success, false);
        assert.equal(sessionIdParamsSchema.safeParse({ id: "5" }).success, true);
    });
});

describe("RegisterSessionInteractor", () => {
    const policy = new SessionPolicy();
    const routinePolicy = new RoutineAccessPolicy();

    test("rechaza roles distintos de CLIENT", async () => {
        const interactor = new RegisterSessionInteractor(
            makeFakeSessionGateway(),
            makeFakeClients(),
            makeFakeAssignments(),
            new RoutineAccessChecker(makeFakeRoutineGateway(), routinePolicy),
            policy,
        );
        const cap = captureOutput<IRegisterSessionResponse>();
        await interactor.execute(
            {
                actor: trainer7,
                routineId: 1,
                durationMinutes: 45,
                exercises: [{ exerciseId: 1, completed: true }],
            },
            cap.output as IRegisterSessionOutputBoundary,
        );
        assert.equal(cap.getFailure()?.code, "SESSION_ACCESS_DENIED");
    });

    test("rechaza rutina no aprobada o asignación no activa", async () => {
        const notApprovedInteractor = new RegisterSessionInteractor(
            makeFakeSessionGateway(),
            makeFakeClients(),
            makeFakeAssignments(),
            new RoutineAccessChecker(
                makeFakeRoutineGateway({ routine: sampleRoutine(1, "Pendiente") }),
                routinePolicy,
            ),
            policy,
        );
        const cap1 = captureOutput<IRegisterSessionResponse>();
        await notApprovedInteractor.execute(
            {
                actor: client9,
                routineId: 1,
                durationMinutes: 30,
                exercises: [{ exerciseId: 1, completed: true }],
            },
            cap1.output as IRegisterSessionOutputBoundary,
        );
        assert.equal(cap1.getFailure()?.code, "ROUTINE_NOT_APPROVED");

        for (const state of ["Inactivo", "Completado"] as AssignmentState[]) {
            const inactiveInteractor = new RegisterSessionInteractor(
                makeFakeSessionGateway(),
                makeFakeClients(),
                makeFakeAssignments({ routineId: 1, clientId: 9, state }),
                new RoutineAccessChecker(makeFakeRoutineGateway(), routinePolicy),
                policy,
            );
            const cap2 = captureOutput<IRegisterSessionResponse>();
            await inactiveInteractor.execute(
                {
                    actor: client9,
                    routineId: 1,
                    durationMinutes: 30,
                    exercises: [{ exerciseId: 1, completed: true }],
                },
                cap2.output as IRegisterSessionOutputBoundary,
            );
            assert.equal(cap2.getFailure()?.code, "ROUTINE_ASSIGNMENT_NOT_ACTIVE");
        }
    });

    test("rechaza ejercicios ajenos a la rutina y fechas futuras", async () => {
        const interactor = new RegisterSessionInteractor(
            makeFakeSessionGateway({ routineExerciseIds: [1, 2, 3, 4, 7] }),
            makeFakeClients(),
            makeFakeAssignments(),
            new RoutineAccessChecker(makeFakeRoutineGateway(), routinePolicy),
            policy,
        );

        const capForeign = captureOutput<IRegisterSessionResponse>();
        await interactor.execute(
            {
                actor: client9,
                routineId: 1,
                date: new Date("2026-10-20T00:00:00.000Z"),
                durationMinutes: 40,
                exercises: [
                    { exerciseId: 1, completed: true },
                    { exerciseId: 99, completed: false },
                ],
            },
            capForeign.output as IRegisterSessionOutputBoundary,
        );
        assert.equal(capForeign.getFailure()?.code, "INVALID_SESSION_DATA");

        const tomorrow = new Date(todayUtcDate().getTime() + 86_400_000);
        const capFuture = captureOutput<IRegisterSessionResponse>();
        await interactor.execute(
            {
                actor: client9,
                routineId: 1,
                date: tomorrow,
                durationMinutes: 40,
                exercises: [{ exerciseId: 1, completed: true }],
            },
            capFuture.output as IRegisterSessionOutputBoundary,
        );
        assert.equal(capFuture.getFailure()?.code, "INVALID_SESSION_DATA");
    });

    test("calcula tasa de finalización y normaliza observaciones y notas por ejercicio", async () => {
        let persisted: INewTrainingSessionData | undefined;
        const interactor = new RegisterSessionInteractor(
            makeFakeSessionGateway({
                routineExerciseIds: [1, 2, 3, 4, 7],
                onCreate: (data) => {
                    persisted = data;
                },
            }),
            makeFakeClients(),
            makeFakeAssignments(),
            new RoutineAccessChecker(makeFakeRoutineGateway(), routinePolicy),
            policy,
        );

        const cap = captureOutput<IRegisterSessionResponse>();
        await interactor.execute(
            {
                actor: client9,
                routineId: 1,
                date: new Date("2026-10-20T00:00:00.000Z"),
                durationMinutes: 55,
                observations: "   ",
                exercises: [
                    { exerciseId: 1, completed: true, notes: "  Buena técnica  " },
                    { exerciseId: 2, completed: false, notes: "   " },
                    { exerciseId: 3, completed: true },
                ],
            },
            cap.output as IRegisterSessionOutputBoundary,
        );

        assert.equal(cap.getFailure(), undefined);
        const res = cap.getSuccess();
        assert.ok(res);
        assert.equal(res.session.completionRate, 40);
        assert.equal(res.session.executedExercisesCount, 3);
        assert.equal(res.session.completedExercisesCount, 2);
        assert.equal(res.session.totalRoutineExercises, 5);
        assert.equal(res.session.observations, null);
        assert.equal(res.session.exercises[0]?.notes, "Buena técnica");
        assert.equal(res.session.exercises[1]?.notes, null);
        assert.equal(res.session.exercises[2]?.notes, null);
        assert.equal(persisted?.completionRate, 40);
        assert.equal(persisted?.exercises[0]?.notes, "Buena técnica");
        assert.equal(persisted?.exercises[1]?.notes, null);
    });
});

describe("ListSessionsInteractor y GetSessionInteractor", () => {
    const policy = new SessionPolicy();

    test("ListSessionsInteractor bloquea a CLIENT consultando otro clientId", async () => {
        const interactor = new ListSessionsInteractor(
            makeFakeSessionGateway(),
            policy,
        );
        const cap = captureOutput<IListSessionsResponse>();
        await interactor.execute(
            {
                actor: client9,
                filters: { clientId: 10, page: 1, limit: 20 },
            },
            cap.output as IListSessionsOutputBoundary,
        );
        assert.equal(cap.getFailure()?.code, "SESSION_ACCESS_DENIED");
    });

    test("ListSessionsInteractor pagina correctamente", async () => {
        const interactor = new ListSessionsInteractor(
            makeFakeSessionGateway({
                listPage: { items: [sampleSession()], total: 21 },
            }),
            policy,
        );
        const cap = captureOutput<IListSessionsResponse>();
        await interactor.execute(
            {
                actor: admin1,
                filters: { page: 1, limit: 20 },
            },
            cap.output as IListSessionsOutputBoundary,
        );
        const res = cap.getSuccess();
        assert.ok(res);
        assert.equal(res.items.length, 1);
        assert.equal(res.total, 21);
        assert.equal(res.totalPages, 2);
    });

    test("GetSessionInteractor respeta existencia y permisos por rol", async () => {
        const notFoundInteractor = new GetSessionInteractor(
            makeFakeSessionGateway({ byId: null }),
            policy,
        );
        const cap404 = captureOutput<IGetSessionResponse>();
        await notFoundInteractor.execute(
            { actor: admin1, sessionId: 999 },
            cap404.output as IGetSessionOutputBoundary,
        );
        assert.equal(cap404.getFailure()?.code, "SESSION_NOT_FOUND");

        const deniedInteractor = new GetSessionInteractor(
            makeFakeSessionGateway({
                byId: {
                    session: sampleSession({ clientId: 9 }),
                    hasGenerationPermission: false,
                    hasValidationPermission: false,
                },
            }),
            policy,
        );
        const cap403 = captureOutput<IGetSessionResponse>();
        await deniedInteractor.execute(
            { actor: client10, sessionId: 1 },
            cap403.output as IGetSessionOutputBoundary,
        );
        assert.equal(cap403.getFailure()?.code, "SESSION_ACCESS_DENIED");
    });

    test("TrainingSessionGatewayImpl mapea duración TIME <-> minutos y ejercicios con notas", async () => {
        const fakeDs: ITrainingSessionDataSource = {
            async findRoutineExerciseIds() {
                return [1, 2];
            },
            async insert(data) {
                return {
                    idSession: 7,
                    idClient: data.idClient,
                    clientName: "Light",
                    idRoutine: data.idRoutine,
                    routineName: "Rutina",
                    programs: [{ id: 1, name: "Prog" }],
                    date: data.date,
                    duration: data.duration,
                    observations: data.observations,
                    exercises: data.exercises.map((item) => ({
                        idExercise: item.idExercise,
                        exerciseName: `Ejercicio ${item.idExercise}`,
                        completed: item.completed,
                        notes: item.notes,
                    })),
                    totalRoutineExercises: data.totalRoutineExercises,
                    completionRate: data.completionRate,
                };
            },
            async findManyByScope() {
                return { items: [], total: 0 };
            },
            async findByIdWithAccess() {
                return null;
            },
        };
        const gateway = new TrainingSessionGatewayImpl(fakeDs);
        const created = await gateway.create({
            clientId: 9,
            routineId: 1,
            date: new Date("2026-10-20T00:00:00.000Z"),
            durationMinutes: 95,
            observations: "Buena",
            exercises: [
                { exerciseId: 1, completed: true, notes: "Muy bien" },
                { exerciseId: 2, completed: false, notes: null },
            ],
            totalRoutineExercises: 2,
            completionRate: 50,
        });
        assert.equal(created.durationMinutes, 95);
        assert.equal(created.executedExercisesCount, 2);
        assert.equal(created.completedExercisesCount, 1);
        assert.equal(created.completionRate, 50);
        assert.deepEqual(created.exercises, [
            {
                exerciseId: 1,
                exerciseName: "Ejercicio 1",
                completed: true,
                notes: "Muy bien",
            },
            {
                exerciseId: 2,
                exerciseName: "Ejercicio 2",
                completed: false,
                notes: null,
            },
        ]);
    });
});
