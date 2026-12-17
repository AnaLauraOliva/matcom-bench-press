/**
 * Pruebas unitarias de solicitudes de ajuste de rutina (sin base de datos ni servidor).
 *
 * Ejecutar:
 *   npm run test:adjustment-requests:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/shared/application-errors.js";
import type {
    CreateAdjustmentRequestResult,
    IAdjustmentRequestFilters,
    IAdjustmentRequestGateway,
    IAdjustmentRequestPage,
    IAdjustmentRequestTarget,
    INewAdjustmentRequestData,
    ITrainerRoutineEligibility,
    UpdateAdjustmentRequestResult,
} from "../src/application/gateways/adjustments/adjustment-request-gateway.js";
import type { IAssignableClientGateway } from "../src/application/gateways/assignments/assignable-client-gateway.js";
import type { IAssignableClient } from "../src/domain/entities/assignments/assignable-client.js";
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
import type { IRegisterRoutineValidationResult } from "../src/domain/entities/validation/routine-validation-result.js";
import { RoutineAccessChecker } from "../src/application/services/routines/routine-access-checker.js";
import type {
    ICreateAdjustmentRequestOutputBoundary,
    ICreateAdjustmentRequestResponse,
} from "../src/application/use-cases/adjustments/create-adjustment-request/create-adjustment-request-boundaries.js";
import { CreateAdjustmentRequestInteractor } from "../src/application/use-cases/adjustments/create-adjustment-request/create-adjustment-request-interactor.js";
import type {
    IGetAdjustmentRequestOutputBoundary,
    IGetAdjustmentRequestResponse,
} from "../src/application/use-cases/adjustments/get-adjustment-request/get-adjustment-request-boundaries.js";
import { GetAdjustmentRequestInteractor } from "../src/application/use-cases/adjustments/get-adjustment-request/get-adjustment-request-interactor.js";
import type {
    IListAdjustmentRequestsOutputBoundary,
    IListAdjustmentRequestsResponse,
} from "../src/application/use-cases/adjustments/list-adjustment-requests/list-adjustment-requests-boundaries.js";
import { ListAdjustmentRequestsInteractor } from "../src/application/use-cases/adjustments/list-adjustment-requests/list-adjustment-requests-interactor.js";
import type {
    IListAdjustmentTrainersOutputBoundary,
    IListAdjustmentTrainersResponse,
} from "../src/application/use-cases/adjustments/list-adjustment-trainers/list-adjustment-trainers-boundaries.js";
import { ListAdjustmentTrainersInteractor } from "../src/application/use-cases/adjustments/list-adjustment-trainers/list-adjustment-trainers-interactor.js";
import type {
    IUpdateAdjustmentRequestStateOutputBoundary,
    IUpdateAdjustmentRequestStateResponse,
} from "../src/application/use-cases/adjustments/update-adjustment-request-state/update-adjustment-request-state-boundaries.js";
import { UpdateAdjustmentRequestStateInteractor } from "../src/application/use-cases/adjustments/update-adjustment-request-state/update-adjustment-request-state-interactor.js";
import type {
    AdjustmentRequestState,
    AdjustmentRequestTargetState,
    IAdjustmentRequest,
    IAdjustmentTrainerOption,
} from "../src/domain/entities/adjustments/adjustment-request.js";
import type { AssignmentState } from "../src/domain/entities/assignments/assignment-state.js";
import type { IProgramGenerationTarget } from "../src/domain/entities/routines/routine-generation.js";
import type { IRoutineSummary } from "../src/domain/entities/routines/routine-summary.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import { AdjustmentRequestPolicy } from "../src/domain/policies/adjustments/adjustment-request-policy.js";
import { RoutineAccessPolicy } from "../src/domain/policies/routines/routine-access-policy.js";
import { RoutineAssignmentPolicy } from "../src/domain/policies/assignments/routine-assignment-policy.js";
import {
    createAdjustmentRequestBodySchema,
    listAdjustmentRequestsQuerySchema,
    updateAdjustmentRequestStateBodySchema,
} from "../src/interfaces/validators/adjustments/adjustment-request-schemas.js";

const client9: IUserActor = { idUser: 9, role: "CLIENT" };
const client10: IUserActor = { idUser: 10, role: "CLIENT" };
const trainer7: IUserActor = { idUser: 7, role: "TRAINER" };
const trainer8: IUserActor = { idUser: 8, role: "TRAINER" };
const headTrainer6: IUserActor = { idUser: 6, role: "HEAD_TRAINER" };
const admin1: IUserActor = { idUser: 1, role: "ADMIN" };

function sampleRequest(
    overrides: Partial<IAdjustmentRequest> = {},
): IAdjustmentRequest {
    return {
        id: 1,
        clientId: 9,
        clientName: "Light Yagami",
        trainerId: 7,
        trainerName: "Anthony Stark",
        routineId: 1,
        routineName: "Fuerza cuerpo completo",
        reason: "Demasiada carga",
        result: null,
        state: "Pendiente",
        date: new Date("2026-12-11T00:00:00.000Z"),
        resolvedAt: null,
        ...overrides,
    };
}

function sampleRoutine(
    id: number,
    status: "Pendiente" | "Aprobada" | "Rechazada" = "Aprobada",
): IRoutineSummary {
    return {
        id,
        name: `Rutina ${id}`,
        date: new Date("2026-12-10T00:00:00.000Z"),
        idCreator: 7,
        creatorName: "Anthony Stark",
        parameters: {
            strength: 1,
            cardio: 0,
            flexibility: 0,
            exercisesNumber: 4,
        },
        programNames: ["Resistencia general"],
        assignedClientsCount: 1,
        automaticGeneration: true,
        isDeleted: false,
        creatorSpecialty: "Resistencia",
        validation: {
            status,
            date: status === "Pendiente" ? null : new Date("2026-12-10T00:00:00.000Z"),
            validatorId: status === "Pendiente" ? null : 6,
            validatorName: status === "Pendiente" ? null : "Satoru Gojo",
            observations: status === "Pendiente" ? null : "OK",
        },
    };
}

class OutputSpy<T> {
    success: T | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(response: T): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

class FakeAdjustmentRequestGateway implements IAdjustmentRequestGateway {
    eligibleTrainers: IAdjustmentTrainerOption[] = [
        {
            trainerId: 7,
            name: "Anthony Stark",
            specialty: "Resistencia",
            isHeadTrainer: false,
        },
    ];
    trainerEligibility: ITrainerRoutineEligibility | null = {
        active: true,
        isHeadTrainer: false,
        hasGenerationPermission: true,
        hasValidationPermission: false,
    };
    requests: IAdjustmentRequest[] = [];
    clientIsActive = true;
    lastFilters: IAdjustmentRequestFilters | undefined;
    appliedCalls: {
        requestId: number;
        clientId: number;
        oldRoutineId: number;
        newRoutineId: number;
        result: string;
    }[] = [];

    findEligibleTrainersForRoutine(): Promise<readonly IAdjustmentTrainerOption[]> {
        return Promise.resolve(this.eligibleTrainers);
    }

    findTrainerEligibilityForRoutine(): Promise<ITrainerRoutineEligibility | null> {
        return Promise.resolve(this.trainerEligibility);
    }

    create(
        data: INewAdjustmentRequestData,
    ): Promise<CreateAdjustmentRequestResult> {
        const hasOpen = this.requests.some(
            (item) =>
                item.clientId === data.clientId &&
                item.routineId === data.routineId &&
                (item.state === "Pendiente" || item.state === "En revisión"),
        );
        if (hasOpen) return Promise.resolve({ outcome: "already-open" });

        const created = sampleRequest({
            id: this.requests.length + 1,
            clientId: data.clientId,
            trainerId: data.trainerId,
            routineId: data.routineId,
            reason: data.reason,
            date: data.date,
        });
        this.requests.push(created);
        return Promise.resolve({ outcome: "created", request: created });
    }

    findVisible(
        _actor: IUserActor,
        filters: IAdjustmentRequestFilters,
    ): Promise<IAdjustmentRequestPage> {
        this.lastFilters = filters;
        return Promise.resolve({
            items: this.requests,
            total: this.requests.length,
        });
    }

    findByIdWithAccess(
        _actor: IUserActor,
        requestId: number,
    ): Promise<IAdjustmentRequestTarget | null> {
        const found = this.requests.find((r) => r.id === requestId);
        if (!found) return Promise.resolve(null);
        return Promise.resolve({
            request: found,
            clientIsActive: this.clientIsActive,
        });
    }

    updateState(data: {
        readonly requestId: number;
        readonly expectedStates: readonly AdjustmentRequestState[];
        readonly state: Exclude<AdjustmentRequestTargetState, "Aplicado">;
        readonly result?: string | null;
        readonly resolvedAt?: Date | null;
    }): Promise<UpdateAdjustmentRequestResult> {
        const index = this.requests.findIndex((r) => r.id === data.requestId);
        if (index < 0) return Promise.resolve({ outcome: "not-found" });
        const current = this.requests[index]!;
        if (!data.expectedStates.includes(current.state)) {
            return Promise.resolve({ outcome: "invalid-state" });
        }
        const updated: IAdjustmentRequest = {
            ...current,
            state: data.state,
            result: data.result !== undefined ? data.result : current.result,
            resolvedAt:
                data.resolvedAt !== undefined
                    ? data.resolvedAt
                    : current.resolvedAt,
        };
        this.requests[index] = updated;
        return Promise.resolve({ outcome: "updated", request: updated });
    }

    applyAdjustment(data: {
        readonly requestId: number;
        readonly expectedStates: readonly AdjustmentRequestState[];
        readonly clientId: number;
        readonly oldRoutineId: number;
        readonly newRoutineId: number;
        readonly result: string;
        readonly resolvedAt: Date;
    }): Promise<UpdateAdjustmentRequestResult> {
        const index = this.requests.findIndex((r) => r.id === data.requestId);
        if (index < 0) return Promise.resolve({ outcome: "not-found" });
        const current = this.requests[index]!;
        if (!data.expectedStates.includes(current.state)) {
            return Promise.resolve({ outcome: "invalid-state" });
        }
        this.appliedCalls.push({
            requestId: data.requestId,
            clientId: data.clientId,
            oldRoutineId: data.oldRoutineId,
            newRoutineId: data.newRoutineId,
            result: data.result,
        });
        const updated: IAdjustmentRequest = {
            ...current,
            state: "Aplicado",
            result: data.result,
            resolvedAt: data.resolvedAt,
        };
        this.requests[index] = updated;
        return Promise.resolve({ outcome: "updated", request: updated });
    }
}

class FakeAssignableClients implements IAssignableClientGateway {
    client: IAssignableClient | null = { id: 9, isActive: true };
    findById(): Promise<IAssignableClient | null> {
        return Promise.resolve(this.client);
    }
}

class FakeRoutineAssignments implements IRoutineAssignmentGateway {
    state: AssignmentState | null = "Activo";
    exists(): Promise<boolean> {
        return Promise.resolve(this.state !== null);
    }
    assign(): Promise<AssignRoutineResult> {
        return Promise.resolve("assigned");
    }
    findOne(routineId: number, clientId: number) {
        if (this.state === null) return Promise.resolve(null);
        return Promise.resolve({ routineId, clientId, state: this.state });
    }
    findByClient() {
        return Promise.resolve([]);
    }
    changeState(): Promise<ChangeAssignmentStateResult> {
        return Promise.resolve("updated");
    }
}

class FakeRoutineGateway implements IRoutineGateway {
    routines = new Map<number, IRoutineWithAccess>();

    setRoutine(
        id: number,
        overrides: Partial<IRoutineWithAccess["facts"]> = {},
        status: "Pendiente" | "Aprobada" | "Rechazada" = "Aprobada",
    ): void {
        this.routines.set(id, {
            routine: sampleRoutine(id, status),
            facts: {
                isAssigned: true,
                hasGenerationPermission: true,
                hasValidationPermission: false,
                hasValidationPermissionInAllPrograms: false,
                ...overrides,
            },
        });
    }

    findByIdWithAccess(
        _actor: IUserActor,
        idRoutine: number,
    ): Promise<IRoutineWithAccess | null> {
        return Promise.resolve(this.routines.get(idRoutine) ?? null);
    }
    findManyByScope(): Promise<IListRoutinesPage> {
        return Promise.resolve({ routines: [], total: 0 });
    }
    findManyByProgram(): Promise<IListRoutinesPage> {
        return Promise.resolve({ routines: [], total: 0 });
    }
    findPendingByValidationPermission(): Promise<IListPendingRoutinesPage> {
        return Promise.resolve({ routines: [], total: 0 });
    }
    registerRoutineValidation(): Promise<IRegisterRoutineValidationResult> {
        throw new Error("No usado");
    }
    findValidationHistory(): Promise<IRoutineValidationHistoryPage> {
        return Promise.resolve({ entries: [], total: 0 });
    }
    hasValidationAction(): Promise<boolean> {
        return Promise.resolve(false);
    }
    markModifiedRoutineAsPending(): Promise<void> {
        return Promise.resolve();
    }
    findProgramsForGeneration(): Promise<readonly IProgramGenerationTarget[]> {
        return Promise.resolve([]);
    }
    findByIdForEdit(): Promise<IRoutineEditState | null> {
        return Promise.resolve(null);
    }
    create(_data: INewRoutineData): Promise<IRoutineSummary> {
        throw new Error("No usado");
    }
    update(): Promise<IRoutineSummary> {
        throw new Error("No usado");
    }
    hasActiveAssignment(): Promise<boolean> {
        return Promise.resolve(false);
    }
    deactivateById(): Promise<void> {
        return Promise.resolve();
    }
    deleteById(): Promise<void> {
        return Promise.resolve();
    }
    listRoutineIds(): Promise<readonly number[]> {
        return Promise.resolve([]);
    }
}

describe("AdjustmentRequestPolicy", () => {
    const policy = new AdjustmentRequestPolicy();

    test("solo CLIENT puede crear solicitudes", () => {
        assert.equal(policy.canCreate("CLIENT"), true);
        assert.equal(policy.canCreate("TRAINER"), false);
        assert.equal(policy.canCreate("HEAD_TRAINER"), false);
        assert.equal(policy.canCreate("ADMIN"), false);
    });

    test("reglas de visibilidad canView por rol", () => {
        const target = {
            clientId: 9,
            trainerId: 7,
        };
        assert.equal(policy.canView(client9, target), true);
        assert.equal(policy.canView(client10, target), false);
        assert.equal(policy.canView(trainer7, target), true);
        assert.equal(policy.canView(trainer8, target), false);
        assert.equal(policy.canView(headTrainer6, target), false);
        assert.equal(
            policy.canView(headTrainer6, {
                clientId: 9,
                trainerId: 6,
            }),
            true,
        );
        assert.equal(policy.canView(admin1, target), true);
    });

    test("reglas de resolución canModifyState por rol", () => {
        const targetForTrainer7 = {
            clientId: 9,
            trainerId: 7,
        };
        const targetForHeadTrainer6 = {
            clientId: 9,
            trainerId: 6,
        };

        assert.equal(
            policy.canModifyState(client9, "Cancelada", targetForTrainer7),
            true,
        );
        assert.equal(
            policy.canModifyState(client9, "Rechazado", targetForTrainer7),
            false,
        );
        assert.equal(
            policy.canModifyState(trainer7, "En revisión", targetForTrainer7),
            true,
        );
        assert.equal(
            policy.canModifyState(trainer8, "Aplicado", targetForTrainer7),
            false,
        );
        assert.equal(
            policy.canModifyState(headTrainer6, "Rechazado", targetForTrainer7),
            false,
        );
        assert.equal(
            policy.canModifyState(
                headTrainer6,
                "Rechazado",
                targetForHeadTrainer6,
            ),
            true,
        );
        assert.equal(
            policy.canModifyState(admin1, "Aplicado", targetForTrainer7),
            true,
        );
    });

    test("transiciones válidas e inválidas de estado", () => {
        assert.equal(policy.isValidTransition("Pendiente", "En revisión"), true);
        assert.equal(policy.isValidTransition("Pendiente", "Aplicado"), true);
        assert.equal(policy.isValidTransition("Pendiente", "Rechazado"), true);
        assert.equal(policy.isValidTransition("Pendiente", "Cancelada"), true);
        assert.equal(policy.isValidTransition("En revisión", "Aplicado"), true);
        assert.equal(policy.isValidTransition("En revisión", "Rechazado"), true);
        assert.equal(policy.isValidTransition("En revisión", "Cancelada"), true);
        assert.equal(
            policy.isValidTransition("En revisión", "En revisión"),
            false,
        );
        assert.equal(policy.isValidTransition("Aplicado", "Rechazado"), false);
        assert.equal(policy.isValidTransition("Rechazado", "Aplicado"), false);
        assert.equal(policy.isValidTransition("Cancelada", "Aplicado"), false);
    });

    test("elegibilidad del entrenador considera activo y permisos según rol", () => {
        assert.equal(
            policy.isTrainerEligibleForRoutine({
                active: true,
                isHeadTrainer: false,
                hasGenerationPermission: true,
                hasValidationPermission: false,
            }),
            true,
        );
        assert.equal(
            policy.isTrainerEligibleForRoutine({
                active: true,
                isHeadTrainer: false,
                hasGenerationPermission: false,
                hasValidationPermission: true,
            }),
            false,
        );
        assert.equal(
            policy.isTrainerEligibleForRoutine({
                active: true,
                isHeadTrainer: true,
                hasGenerationPermission: false,
                hasValidationPermission: true,
            }),
            true,
        );
        assert.equal(
            policy.isTrainerEligibleForRoutine({
                active: false,
                isHeadTrainer: true,
                hasGenerationPermission: true,
                hasValidationPermission: true,
            }),
            false,
        );
    });
});

describe("Casos de uso de solicitudes de ajuste", () => {
    function setup() {
        const requests = new FakeAdjustmentRequestGateway();
        const clients = new FakeAssignableClients();
        const assignments = new FakeRoutineAssignments();
        const routines = new FakeRoutineGateway();
        routines.setRoutine(1);
        routines.setRoutine(4);

        const policy = new AdjustmentRequestPolicy();
        const routineAccessChecker = new RoutineAccessChecker(
            routines,
            new RoutineAccessPolicy(),
        );
        const assignmentPolicy = new RoutineAssignmentPolicy();

        return {
            requests,
            clients,
            assignments,
            routines,
            listTrainers: new ListAdjustmentTrainersInteractor(
                routineAccessChecker,
                requests,
            ),
            create: new CreateAdjustmentRequestInteractor(
                requests,
                clients,
                assignments,
                routineAccessChecker,
                policy,
            ),
            list: new ListAdjustmentRequestsInteractor(requests, policy),
            get: new GetAdjustmentRequestInteractor(requests, policy),
            updateState: new UpdateAdjustmentRequestStateInteractor(
                requests,
                routineAccessChecker,
                policy,
                assignmentPolicy,
            ),
        };
    }

    test("lista entrenadores elegibles si el cliente tiene acceso a la rutina", async () => {
        const { listTrainers } = setup();
        const output = new OutputSpy<IListAdjustmentTrainersResponse>();
        await listTrainers.execute({ actor: client9, routineId: 1 }, output);

        assert.equal(output.failure, undefined);
        assert.equal(output.success?.routineId, 1);
        assert.equal(output.success?.trainers.length, 1);
    });

    test("crea solicitud en estado Pendiente con reason opcional", async () => {
        const { create, requests } = setup();
        const output = new OutputSpy<ICreateAdjustmentRequestResponse>();
        await create.execute(
            { actor: client9, routineId: 1, trainerId: 7, reason: "  " },
            output,
        );

        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.state, "Pendiente");
        assert.equal(output.success?.request.reason, null);
        assert.equal(output.success?.request.result, null);
        assert.equal(output.success?.request.resolvedAt, null);
        assert.equal(requests.requests.length, 1);
    });

    test("rechaza crear segunda solicitud abierta para la misma rutina", async () => {
        const { create, requests } = setup();
        requests.requests = [sampleRequest({ state: "En revisión" })];

        const output = new OutputSpy<ICreateAdjustmentRequestResponse>();
        await create.execute(
            { actor: client9, routineId: 1, trainerId: 7, reason: "Otra" },
            output,
        );
        assert.equal(output.failure?.code, "ADJUSTMENT_REQUEST_ALREADY_EXISTS");
    });

    test("rechaza crear si la rutina asignada no está en estado Activo", async () => {
        const { create, assignments } = setup();
        assignments.state = "Inactivo";
        const output = new OutputSpy<ICreateAdjustmentRequestResponse>();
        await create.execute(
            { actor: client9, routineId: 1, trainerId: 7 },
            output,
        );
        assert.equal(output.failure?.code, "ROUTINE_ASSIGNMENT_NOT_ACTIVE");
    });

    test("rechaza entrenador sin permiso en programas de la rutina", async () => {
        const { create, requests } = setup();
        requests.trainerEligibility = {
            active: true,
            isHeadTrainer: false,
            hasGenerationPermission: false,
            hasValidationPermission: false,
        };
        const output = new OutputSpy<ICreateAdjustmentRequestResponse>();
        await create.execute(
            { actor: client9, routineId: 1, trainerId: 8 },
            output,
        );
        assert.equal(output.failure?.code, "TRAINER_NOT_ELIGIBLE_FOR_ROUTINE");
    });

    test("cliente dueño cancela solicitud abierta", async () => {
        const { requests, updateState } = setup();
        requests.requests = [sampleRequest({ state: "Pendiente" })];
        const output = new OutputSpy<IUpdateAdjustmentRequestStateResponse>();
        await updateState.execute(
            { actor: client9, requestId: 1, state: "Cancelada" },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.state, "Cancelada");
    });

    test("entrenador asignado pasa de Pendiente a En revisión", async () => {
        const { requests, updateState } = setup();
        requests.requests = [sampleRequest({ state: "Pendiente" })];
        const output = new OutputSpy<IUpdateAdjustmentRequestStateResponse>();
        await updateState.execute(
            { actor: trainer7, requestId: 1, state: "En revisión" },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.state, "En revisión");
    });

    test("entrenador distinto al solicitado no puede cambiar estado", async () => {
        const { requests, updateState } = setup();
        requests.requests = [sampleRequest({ state: "Pendiente" })];
        const output = new OutputSpy<IUpdateAdjustmentRequestStateResponse>();
        await updateState.execute(
            { actor: trainer8, requestId: 1, state: "En revisión" },
            output,
        );
        assert.equal(output.failure?.code, "ADJUSTMENT_REQUEST_ACCESS_DENIED");
    });

    test("HEAD_TRAINER no puede resolver solicitudes dirigidas a otro entrenador", async () => {
        const { requests, get, updateState } = setup();
        requests.requests = [sampleRequest({ state: "En revisión", trainerId: 7 })];

        const deniedGet = new OutputSpy<IGetAdjustmentRequestResponse>();
        await get.execute({ actor: headTrainer6, requestId: 1 }, deniedGet);
        assert.equal(deniedGet.failure?.code, "ADJUSTMENT_REQUEST_ACCESS_DENIED");

        const deniedPatch = new OutputSpy<IUpdateAdjustmentRequestStateResponse>();
        await updateState.execute(
            {
                actor: headTrainer6,
                requestId: 1,
                state: "Rechazado",
                result: "No corresponde ajuste todavía",
            },
            deniedPatch,
        );
        assert.equal(deniedPatch.failure?.code, "ADJUSTMENT_REQUEST_ACCESS_DENIED");
        assert.equal(requests.requests[0]?.state, "En revisión");
    });

    test("HEAD_TRAINER sí puede leer y resolver solicitudes asignadas a él", async () => {
        const { requests, get, updateState } = setup();
        requests.requests = [sampleRequest({ state: "En revisión", trainerId: 6 })];

        const allowedGet = new OutputSpy<IGetAdjustmentRequestResponse>();
        await get.execute({ actor: headTrainer6, requestId: 1 }, allowedGet);
        assert.equal(allowedGet.failure, undefined);
        assert.equal(allowedGet.success?.request.id, 1);

        const output = new OutputSpy<IUpdateAdjustmentRequestStateResponse>();
        await updateState.execute(
            {
                actor: headTrainer6,
                requestId: 1,
                state: "Rechazado",
                result: "No corresponde ajuste todavía",
            },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.state, "Rechazado");
        assert.equal(
            output.success?.request.result,
            "No corresponde ajuste todavía",
        );
        assert.notEqual(output.success?.request.resolvedAt, null);
        assert.equal(requests.appliedCalls.length, 0);
    });

    test("ADMIN aplica ajuste con nueva rutina aprobada y guarda id_viejo->id_nuevo", async () => {
        const { requests, updateState } = setup();
        requests.requests = [sampleRequest({ state: "Pendiente", routineId: 1 })];
        const output = new OutputSpy<IUpdateAdjustmentRequestStateResponse>();
        await updateState.execute(
            {
                actor: admin1,
                requestId: 1,
                state: "Aplicado",
                newRoutineId: 4,
            },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.state, "Aplicado");
        assert.equal(output.success?.request.result, "1->4");
        assert.notEqual(output.success?.request.resolvedAt, null);
        assert.deepEqual(requests.appliedCalls, [
            {
                requestId: 1,
                clientId: 9,
                oldRoutineId: 1,
                newRoutineId: 4,
                result: "1->4",
            },
        ]);
    });

    test("rechaza aplicar ajuste con misma rutina o rutina no aprobada", async () => {
        const { requests, routines, updateState } = setup();
        requests.requests = [sampleRequest({ state: "Pendiente", routineId: 1 })];

        const sameOut = new OutputSpy<IUpdateAdjustmentRequestStateResponse>();
        await updateState.execute(
            {
                actor: trainer7,
                requestId: 1,
                state: "Aplicado",
                newRoutineId: 1,
            },
            sameOut,
        );
        assert.equal(sameOut.failure?.code, "SAME_ROUTINE_ADJUSTMENT");

        routines.setRoutine(4, {}, "Pendiente");
        const unapprovedOut =
            new OutputSpy<IUpdateAdjustmentRequestStateResponse>();
        await updateState.execute(
            {
                actor: trainer7,
                requestId: 1,
                state: "Aplicado",
                newRoutineId: 4,
            },
            unapprovedOut,
        );
        assert.equal(unapprovedOut.failure?.code, "ROUTINE_NOT_APPROVED");
    });

    test("get y list respetan el alcance del actor", async () => {
        const { requests, get, list } = setup();
        requests.requests = [sampleRequest({ clientId: 9, trainerId: 7 })];

        const deniedGet = new OutputSpy<IGetAdjustmentRequestResponse>();
        await get.execute({ actor: client10, requestId: 1 }, deniedGet);
        assert.equal(deniedGet.failure?.code, "ADJUSTMENT_REQUEST_ACCESS_DENIED");

        const listOut = new OutputSpy<IListAdjustmentRequestsResponse>();
        await list.execute(
            { actor: client9, filters: { page: 1, limit: 20 } },
            listOut,
        );
        assert.equal(listOut.failure, undefined);
        assert.equal(listOut.success?.total, 1);
    });
});

describe("Esquemas Zod de solicitudes de ajuste", () => {
    test("valida creación opcional de reason", () => {
        assert.equal(
            createAdjustmentRequestBodySchema.safeParse({
                routineId: 1,
                trainerId: 7,
            }).success,
            true,
        );
        assert.equal(
            createAdjustmentRequestBodySchema.safeParse({
                routineId: 1,
                trainerId: 7,
                reason: "Molestia en rodilla",
            }).success,
            true,
        );
    });

    test("valida rango de fechas en query", () => {
        assert.equal(
            listAdjustmentRequestsQuerySchema.safeParse({
                dateFrom: "2026-12-12",
                dateTo: "2026-12-10",
            }).success,
            false,
        );
        assert.equal(
            listAdjustmentRequestsQuerySchema.safeParse({
                state: "En revisión",
                dateFrom: "2026-12-10",
                dateTo: "2026-12-12",
            }).success,
            true,
        );
    });

    test("valida combinaciones de state, newRoutineId y result en PATCH", () => {
        assert.equal(
            updateAdjustmentRequestStateBodySchema.safeParse({
                state: "Aplicado",
            }).success,
            false,
        );
        assert.equal(
            updateAdjustmentRequestStateBodySchema.safeParse({
                state: "Aplicado",
                newRoutineId: 4,
            }).success,
            true,
        );
        assert.equal(
            updateAdjustmentRequestStateBodySchema.safeParse({
                state: "Rechazado",
                newRoutineId: 4,
            }).success,
            false,
        );
        assert.equal(
            updateAdjustmentRequestStateBodySchema.safeParse({
                state: "Rechazado",
                result: "No procede",
            }).success,
            true,
        );
        assert.equal(
            updateAdjustmentRequestStateBodySchema.safeParse({
                state: "Pendiente",
            }).success,
            false,
        );
    });
});
