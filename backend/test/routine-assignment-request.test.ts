/**
 * Pruebas unitarias de las solicitudes de asignación de rutinas.
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:routine-assignment-request
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/shared/application-errors.js";
import type { IAssignableClientGateway } from "../src/application/gateways/assignments/assignable-client-gateway.js";
import type {
    AssignRoutineResult,
    IRoutineAssignmentGateway,
} from "../src/application/gateways/assignments/routine-assignment-gateway.js";
import type {
    IRoutineAssignmentRequestFilters,
    IRoutineAssignmentRequestGateway,
    IRoutineAssignmentRequestStatus,
} from "../src/application/gateways/assignments/routine-assignment-request-gateway.js";
import type { IRoutineGateway } from "../src/application/gateways/routines/routine-gateway.js";
import type {
    ICreateRoutineAssignmentRequestOutputBoundary,
    ICreateRoutineAssignmentRequestResponse,
} from "../src/application/use-cases/assignments/create-routine-assignment-request/create-routine-assignment-request-boundaries.js";
import { CreateRoutineAssignmentRequestInteractor } from "../src/application/use-cases/assignments/create-routine-assignment-request/create-routine-assignment-request-interactor.js";
import type {
    IDeleteRoutineAssignmentRequestOutputBoundary,
} from "../src/application/use-cases/assignments/delete-routine-assignment-request/delete-routine-assignment-request-boundaries.js";
import { DeleteRoutineAssignmentRequestInteractor } from "../src/application/use-cases/assignments/delete-routine-assignment-request/delete-routine-assignment-request-interactor.js";
import type {
    IListRoutineAssignmentRequestsOutputBoundary,
    IListRoutineAssignmentRequestsResponse,
} from "../src/application/use-cases/assignments/list-routine-assignment-requests/list-routine-assignment-requests-boundaries.js";
import { ListRoutineAssignmentRequestsInteractor } from "../src/application/use-cases/assignments/list-routine-assignment-requests/list-routine-assignment-requests-interactor.js";
import type {
    IListRequestableRoutinesOutputBoundary,
    IListRequestableRoutinesResponse,
} from "../src/application/use-cases/assignments/list-requestable-routines/list-requestable-routines-boundaries.js";
import { ListRequestableRoutinesInteractor } from "../src/application/use-cases/assignments/list-requestable-routines/list-requestable-routines-interactor.js";
import type { IRequestableRoutine } from "../src/domain/entities/assignments/requestable-routine.js";
import { requestableRoutinesQuerySchema } from "../src/interfaces/validators/assignments/routine-assignment-request-schemas.js";
import { listRoutineAssignmentRequestsQuerySchema } from "../src/interfaces/validators/assignments/routine-assignment-request-schemas.js";
import { AssignRoutineInteractor } from "../src/application/use-cases/assignments/assign-routine/assign-routine-interactor.js";
import type {
    IAssignRoutineOutputBoundary,
    IAssignRoutineResponse,
} from "../src/application/use-cases/assignments/assign-routine/assign-routine-boundaries.js";
import { RoutineAccessChecker } from "../src/application/services/routines/routine-access-checker.js";
import type {
    IRoutineAssignmentRequest,
    RoutineAssignmentRequestType,
} from "../src/domain/entities/assignments/routine-assignment-request.js";
import type { IRoutineSummary } from "../src/domain/entities/routines/routine-summary.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import { RoutineAccessPolicy } from "../src/domain/policies/routines/routine-access-policy.js";
import { RoutineAssignmentPolicy } from "../src/domain/policies/assignments/routine-assignment-policy.js";
import { RoutineAssignmentRequestPolicy } from "../src/domain/policies/assignments/routine-assignment-request-policy.js";

const client: IUserActor = { idUser: 9, role: "CLIENT" };
const otherClient: IUserActor = { idUser: 10, role: "CLIENT" };
const admin: IUserActor = { idUser: 1, role: "ADMIN" };
const trainer: IUserActor = { idUser: 7, role: "TRAINER" };
const headTrainer: IUserActor = { idUser: 8, role: "HEAD_TRAINER" };

const request = (
    overrides: Partial<IRoutineAssignmentRequest> = {},
): IRoutineAssignmentRequest => ({
    id: 1,
    clientId: 9,
    clientName: "Light Yagami",
    routineId: 2,
    routineName: "Resistencia básica",
    date: new Date("2026-12-10T00:00:00.000Z"),
    type: "ASIGNAR",
    ...overrides,
});

class FakeRoutineAssignmentRequests
    implements IRoutineAssignmentRequestGateway
{
    activeClient = true;
    routine: IRoutineAssignmentRequestStatus | null = {
        approved: true,
        isDeleted: false,
    };
    requestableRoutines: IRequestableRoutine[] = [];
    assigned = false;
    sharedPrograms: number[] = [2];
    permissionInAllPrograms = true;
    requests: IRoutineAssignmentRequest[] = [];
    lastFilters: IRoutineAssignmentRequestFilters | undefined;

    isActiveClient(): Promise<boolean> {
        return Promise.resolve(this.activeClient);
    }
    findRoutinesSharingActiveProgram(): Promise<
        readonly IRequestableRoutine[]
    > {
        return Promise.resolve(this.requestableRoutines);
    }
    findRoutine(): Promise<IRoutineAssignmentRequestStatus | null> {
        return Promise.resolve(this.routine);
    }
    isRoutineAssigned(): Promise<boolean> {
        return Promise.resolve(this.assigned);
    }
    findSharedPrograms(): Promise<number[]> {
        return Promise.resolve(this.sharedPrograms);
    }
    hasPermissionInAllPrograms(): Promise<boolean> {
        return Promise.resolve(this.permissionInAllPrograms);
    }
    exists(clientId: number, routineId: number): Promise<boolean> {
        return Promise.resolve(
            this.requests.some(
                (item) =>
                    item.clientId === clientId &&
                    item.routineId === routineId,
            ),
        );
    }
    create(
        clientId: number,
        routineId: number,
        date: Date,
        type: RoutineAssignmentRequestType,
    ): Promise<IRoutineAssignmentRequest | null> {
        if (
            this.requests.some(
                (item) =>
                    item.clientId === clientId &&
                    item.routineId === routineId,
            )
        ) {
            return Promise.resolve(null);
        }
        const created = request({ clientId, routineId, date, type });
        this.requests.push(created);
        return Promise.resolve(created);
    }
    findVisible(
        _actor: IUserActor,
        filters: IRoutineAssignmentRequestFilters,
    ): Promise<IRoutineAssignmentRequest[]> {
        this.lastFilters = filters;
        return Promise.resolve(this.requests);
    }
    deleteById(requestId: number, actor: IUserActor): Promise<boolean> {
        const index = this.requests.findIndex((item) => {
            if (item.id !== requestId) return false;
            if (actor.role === "ADMIN") return true;
            if (actor.role === "CLIENT") {
                return item.clientId === actor.idUser;
            }
            return this.permissionInAllPrograms;
        });
        if (index < 0) return Promise.resolve(false);
        this.requests.splice(index, 1);
        return Promise.resolve(true);
    }
}

class CreateOutput implements ICreateRoutineAssignmentRequestOutputBoundary {
    success: ICreateRoutineAssignmentRequestResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(
        response: ICreateRoutineAssignmentRequestResponse,
    ): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

class ListOutput implements IListRoutineAssignmentRequestsOutputBoundary {
    success: IListRoutineAssignmentRequestsResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(
        response: IListRoutineAssignmentRequestsResponse,
    ): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

class RequestableRoutinesOutput
    implements IListRequestableRoutinesOutputBoundary
{
    success: IListRequestableRoutinesResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(response: IListRequestableRoutinesResponse): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

class DeleteOutput implements IDeleteRoutineAssignmentRequestOutputBoundary {
    success = false;
    failure: ApplicationError | undefined;
    presentSuccess(): void {
        this.success = true;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

class AssignOutput implements IAssignRoutineOutputBoundary {
    success: IAssignRoutineResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(response: IAssignRoutineResponse): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

const policy = new RoutineAssignmentRequestPolicy();

describe("CreateRoutineAssignmentRequestInteractor", () => {
    test("solo un cliente puede crear solicitudes", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        const output = new CreateOutput();
        await new CreateRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: trainer, clientId: 9, routineId: 2 },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_ASSIGNMENT_REQUEST_ACCESS_DENIED",
        );
    });

    test("un cliente no puede solicitar una rutina para otro", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        const output = new CreateOutput();
        await new CreateRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: client, clientId: 10, routineId: 2 },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_ASSIGNMENT_REQUEST_ACCESS_DENIED",
        );
    });

    test("rechaza una rutina inexistente", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.routine = null;
        const output = new CreateOutput();
        await new CreateRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: client, clientId: 9, routineId: 99 },
            output,
        );
        assert.equal(output.failure?.code, "ROUTINE_NOT_FOUND");
    });

    test("rechaza una rutina no aprobada", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.routine = { approved: false, isDeleted: false };
        const output = new CreateOutput();
        await new CreateRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: client, clientId: 9, routineId: 2 },
            output,
        );
        assert.equal(output.failure?.code, "ROUTINE_NOT_APPROVED");
    });

    test("rechaza una rutina ya asignada al cliente", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.assigned = true;
        const output = new CreateOutput();
        await new CreateRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: client, clientId: 9, routineId: 2 },
            output,
        );
        assert.equal(output.failure?.code, "ROUTINE_ALREADY_ASSIGNED");
    });

    test("rechaza una rutina que no comparte ningún programa con el cliente", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.sharedPrograms = [];
        const output = new CreateOutput();
        await new CreateRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: client, clientId: 9, routineId: 2 },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_NOT_SHARED_WITH_CLIENT",
        );
    });

    test("rechaza un par cliente-rutina duplicado", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.requests = [request()];
        const output = new CreateOutput();
        await new CreateRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: client, clientId: 9, routineId: 2 },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_ASSIGNMENT_REQUEST_ALREADY_EXISTS",
        );
    });

    test("crea la solicitud cuando todo se cumple", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        const output = new CreateOutput();
        await new CreateRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: client, clientId: 9, routineId: 2 },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.clientId, 9);
        assert.equal(output.success?.request.routineId, 2);
        assert.equal(output.success?.request.type, "ASIGNAR");
    });
});

describe("ListRoutineAssignmentRequestsInteractor", () => {
    test("convierte el filtro de fecha en un rango diario", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.requests = [request()];
        const output = new ListOutput();
        await new ListRoutineAssignmentRequestsInteractor(
            gateway,
            policy,
        ).execute(
            { actor: client, date: "2026-12-10" },
            output,
        );
        assert.equal(
            gateway.lastFilters?.date?.gte.toISOString(),
            "2026-12-10T00:00:00.000Z",
        );
        assert.equal(
            gateway.lastFilters?.date?.lt.toISOString(),
            "2026-12-11T00:00:00.000Z",
        );
        assert.equal(output.success?.requests.length, 1);
    });

    test("convierte el rango de fechas y reenvía búsqueda, tipo y orden", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.requests = [request()];
        const output = new ListOutput();
        await new ListRoutineAssignmentRequestsInteractor(
            gateway,
            policy,
        ).execute(
            {
                actor: admin,
                search: "light",
                type: "ASIGNAR",
                dateFrom: "2026-12-01",
                dateTo: "2026-12-10",
                sortBy: "routineName",
                sortOrder: "asc",
            },
            output,
        );
        assert.equal(gateway.lastFilters?.search, "light");
        assert.equal(gateway.lastFilters?.type, "ASIGNAR");
        assert.equal(
            gateway.lastFilters?.dateRange?.from?.toISOString(),
            "2026-12-01T00:00:00.000Z",
        );
        assert.equal(
            gateway.lastFilters?.dateRange?.to?.toISOString(),
            "2026-12-11T00:00:00.000Z",
        );
        assert.equal(gateway.lastFilters?.sortBy, "routineName");
        assert.equal(gateway.lastFilters?.sortOrder, "asc");
        assert.equal(output.success?.requests.length, 1);
    });

    test("admite un rango abierto solo con dateTo", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        const output = new ListOutput();
        await new ListRoutineAssignmentRequestsInteractor(
            gateway,
            policy,
        ).execute(
            { actor: admin, dateTo: "2026-12-10" },
            output,
        );
        assert.equal(gateway.lastFilters?.dateRange?.from, undefined);
        assert.equal(
            gateway.lastFilters?.dateRange?.to?.toISOString(),
            "2026-12-11T00:00:00.000Z",
        );
    });
});

describe("DeleteRoutineAssignmentRequestInteractor", () => {
    test("el cliente puede cancelar su propia solicitud", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.requests = [request()];
        const output = new DeleteOutput();
        await new DeleteRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute({ actor: client, requestId: 1 }, output);
        assert.equal(output.failure, undefined);
        assert.equal(output.success, true);
        assert.equal(gateway.requests.length, 0);
    });

    test("el cliente no puede cancelar una solicitud ajena", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.requests = [request()];
        const output = new DeleteOutput();
        await new DeleteRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute({ actor: otherClient, requestId: 1 }, output);
        assert.equal(
            output.failure?.code,
            "ROUTINE_ASSIGNMENT_REQUEST_NOT_FOUND",
        );
    });

    test("el admin puede rechazar cualquier solicitud", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.requests = [request()];
        const output = new DeleteOutput();
        await new DeleteRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute({ actor: admin, requestId: 1 }, output);
        assert.equal(output.failure, undefined);
        assert.equal(output.success, true);
    });

    test("un entrenador solo rechaza si atiende todos los programas compartidos", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.requests = [request()];
        gateway.permissionInAllPrograms = false;
        const output = new DeleteOutput();
        await new DeleteRoutineAssignmentRequestInteractor(
            gateway,
            policy,
        ).execute({ actor: trainer, requestId: 1 }, output);
        assert.equal(
            output.failure?.code,
            "ROUTINE_ASSIGNMENT_REQUEST_NOT_FOUND",
        );
        assert.equal(gateway.requests.length, 1);
    });
});

const routine: IRoutineSummary = {
    id: 2,
    name: "Resistencia básica",
    date: new Date("2026-10-12T00:00:00.000Z"),
    idCreator: 7,
    creatorName: "Anthony Stark",
    parameters: {
        exercisesNumber: 4,
        strength: 0.5,
        cardio: 0.5,
        flexibility: 0,
    },
    programNames: ["Resistencia general"],
    assignedClientsCount: 0,
    automaticGeneration: true,
    isDeleted: false,
    creatorSpecialty: "Acondicionamiento físico",
    validation: {
        status: "Aprobada",
        validatorId: 6,
        validatorName: "Satoru Gojo",
        date: new Date("2026-10-13T00:00:00.000Z"),
        observations: "Distribución equilibrada",
    },
};

const routineFacts = {
    isAssigned: false,
    hasGenerationPermission: true,
    hasValidationPermission: false,
    hasValidationPermissionInAllPrograms: false,
};

class FakeAssignments implements IRoutineAssignmentGateway {
    result: AssignRoutineResult = "assigned";
    lastOptions: undefined;
    exists(): Promise<boolean> {
        return Promise.resolve(false);
    }
    assign(): Promise<AssignRoutineResult> {
        return Promise.resolve(this.result);
    }
    findOne(): Promise<null> {
        return Promise.resolve(null);
    }
    findByClient(): Promise<readonly []> {
        return Promise.resolve([]);
    }
    changeState(): Promise<"not-found"> {
        return Promise.resolve("not-found");
    }
}

const setupAssignment = (
    actor: IUserActor,
    requests: FakeRoutineAssignmentRequests,
) => {
    const routines = {
        findByIdWithAccess: async () => ({
            routine,
            facts: routineFacts,
        }),
    } as unknown as IRoutineGateway;
    const clients: IAssignableClientGateway = {
        findById: async () => ({ id: 9, isActive: true }),
    };
    const assignments = new FakeAssignments();
    const interactor = new AssignRoutineInteractor(
        new RoutineAccessChecker(routines, new RoutineAccessPolicy()),
        new RoutineAssignmentPolicy(),
        clients,
        assignments,
        requests,
    );
    const output = new AssignOutput();
    return { interactor, assignments, output, actor };
};

describe("AssignRoutineInteractor (solicitud opcional)", () => {
    test("un entrenador sin solicitud pendiente también puede asignar", async () => {
        const requests = new FakeRoutineAssignmentRequests();
        const { interactor, output } = setupAssignment(
            trainer,
            requests,
        );
        await interactor.execute(
            { actor: trainer, routineId: 2, clientId: 9 },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.routineId, 2);
    });

    test("un entrenador con solicitud y permiso en todos los programas acepta", async () => {
        const requests = new FakeRoutineAssignmentRequests();
        requests.requests = [request()];
        const { interactor, assignments, output } = setupAssignment(
            trainer,
            requests,
        );
        await interactor.execute(
            { actor: trainer, routineId: 2, clientId: 9 },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.routineId, 2);
        assert.equal(assignments.lastOptions, undefined);
    });

    test("un jefe de sala sin permiso en todos los programas compartidos no acepta", async () => {
        const requests = new FakeRoutineAssignmentRequests();
        requests.requests = [request()];
        requests.permissionInAllPrograms = false;
        const { interactor, output } = setupAssignment(
            headTrainer,
            requests,
        );
        await interactor.execute(
            { actor: headTrainer, routineId: 2, clientId: 9 },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_ASSIGNMENT_PERMISSION_DENIED",
        );
    });

    test("el admin asigna directamente sin solicitud", async () => {
        const requests = new FakeRoutineAssignmentRequests();
        const { interactor, assignments, output } = setupAssignment(
            admin,
            requests,
        );
        await interactor.execute(
            { actor: admin, routineId: 2, clientId: 9 },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(assignments.lastOptions, undefined);
    });

    test("el admin tampoco asigna si la rutina no comparte programas con el cliente", async () => {
        const requests = new FakeRoutineAssignmentRequests();
        requests.sharedPrograms = [];
        const { interactor, output } = setupAssignment(admin, requests);
        await interactor.execute(
            { actor: admin, routineId: 2, clientId: 9 },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_NOT_SHARED_WITH_CLIENT",
        );
    });
});

describe("ListRequestableRoutinesInteractor", () => {
    test("solo un cliente puede consultar sus rutinas solicitables", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        const output = new RequestableRoutinesOutput();
        await new ListRequestableRoutinesInteractor(
            gateway,
            policy,
        ).execute({ actor: trainer, clientId: 9 }, output);
        assert.equal(
            output.failure?.code,
            "ROUTINE_ASSIGNMENT_REQUEST_ACCESS_DENIED",
        );
    });

    test("un cliente no puede consultar las rutinas de otro cliente", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        const output = new RequestableRoutinesOutput();
        await new ListRequestableRoutinesInteractor(
            gateway,
            policy,
        ).execute({ actor: client, clientId: 10 }, output);
        assert.equal(
            output.failure?.code,
            "ROUTINE_ASSIGNMENT_REQUEST_ACCESS_DENIED",
        );
    });

    test("rechaza un cliente inexistente o inactivo", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.activeClient = false;
        const output = new RequestableRoutinesOutput();
        await new ListRequestableRoutinesInteractor(
            gateway,
            policy,
        ).execute({ actor: client, clientId: 9 }, output);
        assert.equal(output.failure?.code, "CLIENT_NOT_FOUND");
    });

    test("devuelve id, nombre, ejercicios, creador y programas compartidos", async () => {
        const gateway = new FakeRoutineAssignmentRequests();
        gateway.requestableRoutines = [
            {
                id: 2,
                name: "Resistencia básica",
                exercises: ["Press banca", "Sentadilla"],
                idCreator: 7,
                creatorName: "Anthony Stark",
                programs: [
                    { id: 3, name: "Fuerza total" },
                    { id: 5, name: "Resistencia general" },
                ],
            },
        ];
        const output = new RequestableRoutinesOutput();
        await new ListRequestableRoutinesInteractor(
            gateway,
            policy,
        ).execute({ actor: client, clientId: 9 }, output);
        assert.deepEqual(output.success, {
            clientId: 9,
            routines: [
                {
                    id: 2,
                    name: "Resistencia básica",
                    exercises: ["Press banca", "Sentadilla"],
                    idCreator: 7,
                    creatorName: "Anthony Stark",
                    programs: [
                        { id: 3, name: "Fuerza total" },
                        { id: 5, name: "Resistencia general" },
                    ],
                },
            ],
        });
    });
});

describe("requestableRoutinesQuerySchema", () => {
    test("exige un clientId entero positivo", () => {
        assert.equal(
            requestableRoutinesQuerySchema.safeParse({ clientId: "9" })
                .success,
            true,
        );
        assert.equal(
            requestableRoutinesQuerySchema.safeParse({ clientId: "0" })
                .success,
            false,
        );
        assert.equal(
            requestableRoutinesQuerySchema.safeParse({}).success,
            false,
        );
    });
});

describe("listRoutineAssignmentRequestsQuerySchema", () => {
    test("date no puede combinarse con dateFrom/dateTo", () => {
        assert.equal(
            listRoutineAssignmentRequestsQuerySchema.safeParse({
                date: "2026-12-10",
                dateFrom: "2026-12-01",
            }).success,
            false,
        );
        assert.equal(
            listRoutineAssignmentRequestsQuerySchema.safeParse({
                date: "2026-12-10",
                dateTo: "2026-12-31",
            }).success,
            false,
        );
        assert.equal(
            listRoutineAssignmentRequestsQuerySchema.safeParse({
                date: "2026-12-10",
            }).success,
            true,
        );
        assert.equal(
            listRoutineAssignmentRequestsQuerySchema.safeParse({
                dateFrom: "2026-12-01",
                dateTo: "2026-12-31",
            }).success,
            true,
        );
    });
});
