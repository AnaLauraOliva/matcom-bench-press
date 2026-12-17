/**
 * Pruebas unitarias de las solicitudes de inscripción a programas.
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:enrollment-request
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/shared/application-errors.js";
import type {
    IEnrollmentRequestFilters,
    IEnrollmentRequestGateway,
    IProgramEnrollmentRequestStatus,
} from "../src/application/gateways/enrollments/enrollment-request-gateway.js";
import type {
    IClientFilters,
    IClientGateway,
    IClientPage,
} from "../src/application/gateways/clients/client-gateway.js";
import type {
    IChangeEnrollmentStateOutputBoundary,
    IChangeEnrollmentStateResponse,
} from "../src/application/use-cases/enrollments/change-enrollment-state/change-enrollment-state-boundaries.js";
import { ChangeEnrollmentStateInteractor } from "../src/application/use-cases/enrollments/change-enrollment-state/change-enrollment-state-interactor.js";
import type {
    ICreateEnrollmentRequestOutputBoundary,
    ICreateEnrollmentRequestResponse,
} from "../src/application/use-cases/enrollments/create-enrollment-request/create-enrollment-request-boundaries.js";
import { CreateEnrollmentRequestInteractor } from "../src/application/use-cases/enrollments/create-enrollment-request/create-enrollment-request-interactor.js";
import type {
    IDeleteEnrollmentRequestOutputBoundary,
} from "../src/application/use-cases/enrollments/delete-enrollment-request/delete-enrollment-request-boundaries.js";
import { DeleteEnrollmentRequestInteractor } from "../src/application/use-cases/enrollments/delete-enrollment-request/delete-enrollment-request-interactor.js";
import type {
    IListEnrollmentRequestsOutputBoundary,
    IListEnrollmentRequestsResponse,
} from "../src/application/use-cases/enrollments/list-enrollment-requests/list-enrollment-requests-boundaries.js";
import { ListEnrollmentRequestsInteractor } from "../src/application/use-cases/enrollments/list-enrollment-requests/list-enrollment-requests-interactor.js";
import type {
    IListActiveProgramsOutputBoundary,
    IListActiveProgramsResponse,
} from "../src/application/use-cases/programs/list-active-programs/list-active-programs-boundaries.js";
import { ListActiveProgramsInteractor } from "../src/application/use-cases/programs/list-active-programs/list-active-programs-interactor.js";
import {
    activeProgramsQuerySchema,
    listEnrollmentRequestsQuerySchema,
} from "../src/interfaces/validators/enrollments/enrollment-request-schemas.js";
import type {
    EnrollmentRequestType,
    IEnrollmentRequest,
} from "../src/domain/entities/enrollments/enrollment-request.js";
import type {
    IClientProgramEnrollment,
} from "../src/domain/entities/clients/client-summary.js";
import type { EnrollmentState } from "../src/domain/entities/enrollments/enrollment-state.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import type { MemberAccessScope } from "../src/domain/policies/shared/member-access-scope.js";
import { ClientAccessPolicy } from "../src/domain/policies/clients/client-access-policy.js";
import { EnrollmentRequestPolicy } from "../src/domain/policies/enrollments/enrollment-request-policy.js";

const client: IUserActor = { idUser: 9, role: "CLIENT" };
const otherClient: IUserActor = { idUser: 10, role: "CLIENT" };
const admin: IUserActor = { idUser: 1, role: "ADMIN" };
const trainer: IUserActor = { idUser: 7, role: "TRAINER" };
const headTrainer: IUserActor = { idUser: 8, role: "HEAD_TRAINER" };

const request = (overrides: Partial<IEnrollmentRequest> = {}): IEnrollmentRequest => ({
    id: 1,
    clientId: 9,
    clientName: "Light Yagami",
    programId: 1,
    programName: "Hipertrofia inicial",
    date: new Date("2026-12-10T00:00:00.000Z"),
    type: "ASIGNAR",
    ...overrides,
});

class FakeEnrollmentRequests implements IEnrollmentRequestGateway {
    activeClient = true;
    program: IProgramEnrollmentRequestStatus | null = { active: true };
    activePrograms: { id: number; name: string }[] = [];
    requests: IEnrollmentRequest[] = [];
    lastFilters: IEnrollmentRequestFilters | undefined;
    // Programas que atienden el entrenador y el jefe de sala de prueba.
    attendedPrograms = new Set<number>([1]);

    isActiveClient(): Promise<boolean> {
        return Promise.resolve(this.activeClient);
    }
    findActivePrograms(): Promise<readonly { id: number; name: string }[]> {
        return Promise.resolve(this.activePrograms);
    }
    findProgram(): Promise<IProgramEnrollmentRequestStatus | null> {
        return Promise.resolve(this.program);
    }
    exists(clientId: number, programId: number): Promise<boolean> {
        return Promise.resolve(
            this.requests.some(
                (item) =>
                    item.clientId === clientId && item.programId === programId,
            ),
        );
    }
    create(
        clientId: number,
        programId: number,
        date: Date,
        type: EnrollmentRequestType,
    ): Promise<IEnrollmentRequest | null> {
        if (this.requests.some((item) => item.clientId === clientId && item.programId === programId)) {
            return Promise.resolve(null);
        }
        const created = request({ clientId, programId, date, type });
        this.requests.push(created);
        return Promise.resolve(created);
    }
    findVisible(
        _actor: IUserActor,
        filters: IEnrollmentRequestFilters,
    ): Promise<IEnrollmentRequest[]> {
        this.lastFilters = filters;
        return Promise.resolve(this.requests);
    }
    deleteById(requestId: number, actor: IUserActor): Promise<boolean> {
        const index = this.requests.findIndex((item) => {
            if (item.id !== requestId) return false;
            if (actor.role === "ADMIN") return true;
            if (actor.role === "CLIENT") return item.clientId === actor.idUser;
            return this.attendedPrograms.has(item.programId);
        });
        if (index < 0) return Promise.resolve(false);
        this.requests.splice(index, 1);
        return Promise.resolve(true);
    }
}

class CreateOutput implements ICreateEnrollmentRequestOutputBoundary {
    success: ICreateEnrollmentRequestResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(response: ICreateEnrollmentRequestResponse): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

class ListOutput implements IListEnrollmentRequestsOutputBoundary {
    success: IListEnrollmentRequestsResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(response: IListEnrollmentRequestsResponse): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

class ActiveProgramsOutput implements IListActiveProgramsOutputBoundary {
    success: IListActiveProgramsResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(response: IListActiveProgramsResponse): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

class DeleteOutput implements IDeleteEnrollmentRequestOutputBoundary {
    success = false;
    failure: ApplicationError | undefined;
    presentSuccess(): void {
        this.success = true;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

const policy = new EnrollmentRequestPolicy();

describe("CreateEnrollmentRequestInteractor", () => {
    test("solo un cliente puede crear solicitudes", async () => {
        const gateway = new FakeEnrollmentRequests();
        const output = new CreateOutput();
        await new CreateEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: trainer, clientId: 9, programId: 1 },
            output,
        );
        assert.equal(output.failure?.code, "ENROLLMENT_REQUEST_ACCESS_DENIED");
    });

    test("un cliente no puede solicitar la inscripción de otro", async () => {
        const gateway = new FakeEnrollmentRequests();
        const output = new CreateOutput();
        await new CreateEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: client, clientId: 10, programId: 1 },
            output,
        );
        assert.equal(output.failure?.code, "ENROLLMENT_REQUEST_ACCESS_DENIED");
    });

    test("rechaza un programa inexistente", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.program = null;
        const output = new CreateOutput();
        await new CreateEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: client, clientId: 9, programId: 99 },
            output,
        );
        assert.equal(output.failure?.code, "PROGRAM_NOT_FOUND");
    });

    test("rechaza un programa inactivo", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.program = { active: false };
        const output = new CreateOutput();
        await new CreateEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: client, clientId: 9, programId: 1 },
            output,
        );
        assert.equal(output.failure?.code, "PROGRAM_INACTIVE");
    });

    test("rechaza un par cliente-programa duplicado", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.requests = [request()];
        const output = new CreateOutput();
        await new CreateEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: client, clientId: 9, programId: 1 },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ENROLLMENT_REQUEST_ALREADY_EXISTS",
        );
    });

    test("crea la solicitud cuando todo se cumple", async () => {
        const gateway = new FakeEnrollmentRequests();
        const output = new CreateOutput();
        await new CreateEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: client, clientId: 9, programId: 1 },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.clientId, 9);
        assert.equal(output.success?.request.programId, 1);
        assert.equal(output.success?.request.clientName, "Light Yagami");
    });
});

describe("ListEnrollmentRequestsInteractor", () => {
    test("convierte el filtro de fecha en un rango diario", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.requests = [request()];
        const output = new ListOutput();
        await new ListEnrollmentRequestsInteractor(gateway, policy).execute(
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
        const gateway = new FakeEnrollmentRequests();
        gateway.requests = [request()];
        const output = new ListOutput();
        await new ListEnrollmentRequestsInteractor(gateway, policy).execute(
            {
                actor: admin,
                search: "light",
                type: "ASIGNAR",
                dateFrom: "2026-12-01",
                dateTo: "2026-12-10",
                sortBy: "clientName",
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
        assert.equal(gateway.lastFilters?.sortBy, "clientName");
        assert.equal(gateway.lastFilters?.sortOrder, "asc");
        assert.equal(output.success?.requests.length, 1);
    });

    test("admite un rango abierto solo con dateFrom", async () => {
        const gateway = new FakeEnrollmentRequests();
        const output = new ListOutput();
        await new ListEnrollmentRequestsInteractor(gateway, policy).execute(
            { actor: admin, dateFrom: "2026-12-01" },
            output,
        );
        assert.equal(
            gateway.lastFilters?.dateRange?.from?.toISOString(),
            "2026-12-01T00:00:00.000Z",
        );
        assert.equal(gateway.lastFilters?.dateRange?.to, undefined);
    });
});

describe("DeleteEnrollmentRequestInteractor", () => {
    test("el cliente puede cancelar su propia solicitud", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.requests = [request()];
        const output = new DeleteOutput();
        await new DeleteEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: client, requestId: 1 },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success, true);
        assert.equal(gateway.requests.length, 0);
    });

    test("el cliente no puede cancelar una solicitud ajena", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.requests = [request()];
        const output = new DeleteOutput();
        await new DeleteEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: otherClient, requestId: 1 },
            output,
        );
        assert.equal(output.failure?.code, "ENROLLMENT_REQUEST_NOT_FOUND");
    });

    test("el admin puede rechazar cualquier solicitud", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.requests = [request()];
        const output = new DeleteOutput();
        await new DeleteEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: admin, requestId: 1 },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success, true);
    });

    test("un entrenador puede rechazar una solicitud de un programa que atiende", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.requests = [request()];
        const output = new DeleteOutput();
        await new DeleteEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: trainer, requestId: 1 },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success, true);
        assert.equal(gateway.requests.length, 0);
    });

    test("un entrenador no puede rechazar una solicitud de un programa que no atiende", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.requests = [request({ programId: 2 })];
        const output = new DeleteOutput();
        await new DeleteEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: trainer, requestId: 1 },
            output,
        );
        assert.equal(output.failure?.code, "ENROLLMENT_REQUEST_NOT_FOUND");
        assert.equal(gateway.requests.length, 1);
    });

    test("un jefe de sala puede rechazar una solicitud de un programa que atiende", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.requests = [request()];
        const output = new DeleteOutput();
        await new DeleteEnrollmentRequestInteractor(gateway, policy).execute(
            { actor: headTrainer, requestId: 1 },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success, true);
        assert.equal(gateway.requests.length, 0);
    });
});

class FakeClients implements IClientGateway {
    enrollment: IClientProgramEnrollment | null = {
        programId: 1,
        programName: "Hipertrofia inicial",
        programObjective: "Aumentar fuerza",
        programActive: true,
        state: "Activo",
        registrationDate: new Date("2026-12-01T00:00:00.000Z"),
    };
    updatedState: EnrollmentState | undefined;

    findManyByScope(
        _scope: MemberAccessScope,
        _filters: IClientFilters,
    ): Promise<IClientPage> {
        return Promise.resolve({ items: [], total: 0 });
    }
    exists(): Promise<boolean> {
        return Promise.resolve(true);
    }
    findEnrollments(): Promise<IClientProgramEnrollment[]> {
        return Promise.resolve([]);
    }
    findEnrollment(
        _clientId: number,
        programId: number,
    ): Promise<IClientProgramEnrollment | null> {
        return Promise.resolve(
            this.enrollment?.programId === programId ? this.enrollment : null,
        );
    }
    updateEnrollmentState(
        _clientId: number,
        _programId: number,
        state: EnrollmentState,
    ): Promise<IClientProgramEnrollment> {
        this.updatedState = state;
        const updated = { ...(this.enrollment as IClientProgramEnrollment), state };
        this.enrollment = updated;
        return Promise.resolve(updated);
    }
}

class ChangeStateOutput implements IChangeEnrollmentStateOutputBoundary {
    success: IChangeEnrollmentStateResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(response: IChangeEnrollmentStateResponse): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

describe("ChangeEnrollmentStateInteractor", () => {
    const clientPolicy = new ClientAccessPolicy();
    const setup = (enrollment: IClientProgramEnrollment | null = {
        programId: 1,
        programName: "Hipertrofia inicial",
        programObjective: "Aumentar fuerza",
        programActive: true,
        state: "Activo",
        registrationDate: new Date("2026-12-01T00:00:00.000Z"),
    }) => {
        const clients = new FakeClients();
        clients.enrollment = enrollment;
        const requests = new FakeEnrollmentRequests();
        const interactor = new ChangeEnrollmentStateInteractor(
            clients,
            requests,
            clientPolicy,
        );
        return { clients, requests, interactor };
    };

    test("el cliente pide la baja y se crea una solicitud DESASIGNAR", async () => {
        const { clients, requests, interactor } = setup();
        const output = new ChangeStateOutput();
        await interactor.execute(
            { actor: client, clientId: 9, programId: 1, state: "Inactivo" },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request?.type, "DESASIGNAR");
        assert.equal(requests.requests.length, 1);
        assert.equal(clients.updatedState, undefined);
    });

    test("el cliente pide reincorporarse y se crea una solicitud REASIGNAR", async () => {
        const { requests, interactor } = setup({
            programId: 1,
            programName: "Hipertrofia inicial",
            programObjective: "Aumentar fuerza",
            programActive: true,
            state: "Inactivo",
            registrationDate: new Date("2026-12-01T00:00:00.000Z"),
        });
        const output = new ChangeStateOutput();
        await interactor.execute(
            { actor: client, clientId: 9, programId: 1, state: "Activo" },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request?.type, "REASIGNAR");
        assert.equal(requests.requests.length, 1);
    });

    test("el cliente no puede solicitar Completado", async () => {
        const { interactor } = setup();
        const output = new ChangeStateOutput();
        await interactor.execute(
            { actor: client, clientId: 9, programId: 1, state: "Completado" },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ENROLLMENT_REQUEST_STATE_NOT_ALLOWED",
        );
    });

    test("un entrenador no puede poner el estado Completado", async () => {
        const { clients, interactor } = setup();
        const output = new ChangeStateOutput();
        await interactor.execute(
            { actor: trainer, clientId: 9, programId: 1, state: "Completado" },
            output,
        );
        assert.equal(output.failure?.code, "CLIENT_ACCESS_DENIED");
        assert.equal(clients.updatedState, undefined);
    });

    test("un jefe de sala no puede poner el estado Completado", async () => {
        const { clients, interactor } = setup();
        const output = new ChangeStateOutput();
        await interactor.execute(
            { actor: headTrainer, clientId: 9, programId: 1, state: "Completado" },
            output,
        );
        assert.equal(output.failure?.code, "CLIENT_ACCESS_DENIED");
        assert.equal(clients.updatedState, undefined);
    });

    test("el cliente no puede solicitar cambios sobre otro cliente", async () => {
        const { interactor } = setup();
        const output = new ChangeStateOutput();
        await interactor.execute(
            { actor: client, clientId: 10, programId: 1, state: "Inactivo" },
            output,
        );
        assert.equal(output.failure?.code, "CLIENT_ACCESS_DENIED");
    });

    test("no se permite más de una solicitud pendiente por cliente-programa", async () => {
        const { requests, interactor } = setup();
        requests.requests = [request()];
        const output = new ChangeStateOutput();
        await interactor.execute(
            { actor: client, clientId: 9, programId: 1, state: "Inactivo" },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ENROLLMENT_REQUEST_ALREADY_EXISTS",
        );
    });

    test("el admin sigue cambiando el estado directamente", async () => {
        const { clients, requests, interactor } = setup();
        const output = new ChangeStateOutput();
        await interactor.execute(
            { actor: admin, clientId: 9, programId: 1, state: "Inactivo" },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.enrollment?.state, "Inactivo");
        assert.equal(clients.updatedState, "Inactivo");
        assert.equal(requests.requests.length, 0);
    });

    test("no se puede pedir REASIGNAR si el programa está inactivo", async () => {
        const { interactor } = setup({
            programId: 1,
            programName: "Hipertrofia inicial",
            programObjective: "Aumentar fuerza",
            programActive: false,
            state: "Inactivo",
            registrationDate: new Date("2026-12-01T00:00:00.000Z"),
        });
        const output = new ChangeStateOutput();
        await interactor.execute(
            { actor: client, clientId: 9, programId: 1, state: "Activo" },
            output,
        );
        assert.equal(output.failure?.code, "PROGRAM_INACTIVE");
    });
});

describe("ListActiveProgramsInteractor", () => {
    test("solo un cliente puede consultar los programas activos", async () => {
        const gateway = new FakeEnrollmentRequests();
        const output = new ActiveProgramsOutput();
        await new ListActiveProgramsInteractor(gateway, policy).execute(
            { actor: trainer, clientId: 9 },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ENROLLMENT_REQUEST_ACCESS_DENIED",
        );
    });

    test("un cliente solo puede consultar los programas para sí mismo", async () => {
        const gateway = new FakeEnrollmentRequests();
        const output = new ActiveProgramsOutput();
        await new ListActiveProgramsInteractor(gateway, policy).execute(
            { actor: client, clientId: 10 },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ENROLLMENT_REQUEST_ACCESS_DENIED",
        );
    });

    test("rechaza un cliente inexistente o inactivo", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.activeClient = false;
        const output = new ActiveProgramsOutput();
        await new ListActiveProgramsInteractor(gateway, policy).execute(
            { actor: client, clientId: 9 },
            output,
        );
        assert.equal(output.failure?.code, "CLIENT_NOT_FOUND");
    });

    test("devuelve id y nombre de los programas activos", async () => {
        const gateway = new FakeEnrollmentRequests();
        gateway.activePrograms = [
            { id: 1, name: "Hipertrofia inicial" },
            { id: 3, name: "Movilidad y Bienestar" },
        ];
        const output = new ActiveProgramsOutput();
        await new ListActiveProgramsInteractor(gateway, policy).execute(
            { actor: client, clientId: 9 },
            output,
        );
        assert.deepEqual(output.success, {
            clientId: 9,
            programs: [
                { id: 1, name: "Hipertrofia inicial" },
                { id: 3, name: "Movilidad y Bienestar" },
            ],
        });
    });
});

describe("activeProgramsQuerySchema", () => {
    test("exige un clientId entero positivo", () => {
        assert.equal(
            activeProgramsQuerySchema.safeParse({ clientId: "9" }).success,
            true,
        );
        assert.equal(
            activeProgramsQuerySchema.safeParse({ clientId: "0" }).success,
            false,
        );
        assert.equal(
            activeProgramsQuerySchema.safeParse({}).success,
            false,
        );
    });
});

describe("listEnrollmentRequestsQuerySchema", () => {
    test("date no puede combinarse con dateFrom/dateTo", () => {
        assert.equal(
            listEnrollmentRequestsQuerySchema.safeParse({
                date: "2026-12-10",
                dateFrom: "2026-12-01",
            }).success,
            false,
        );
        assert.equal(
            listEnrollmentRequestsQuerySchema.safeParse({
                date: "2026-12-10",
                dateTo: "2026-12-31",
            }).success,
            false,
        );
        assert.equal(
            listEnrollmentRequestsQuerySchema.safeParse({
                date: "2026-12-10",
            }).success,
            true,
        );
        assert.equal(
            listEnrollmentRequestsQuerySchema.safeParse({
                dateFrom: "2026-12-01",
                dateTo: "2026-12-31",
            }).success,
            true,
        );
    });
});
