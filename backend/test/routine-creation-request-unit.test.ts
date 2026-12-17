/**
 * Pruebas unitarias de las solicitudes de creación de rutinas.
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:routine-creation-request:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/shared/application-errors.js";
import type {
    IRoutineCreationRequestFilters,
    IRoutineCreationRequestGateway,
    IProgramStatus,
} from "../src/application/gateways/routine-creation-requests/routine-creation-request-gateway.js";
import type {
    ICreateRoutineCreationRequestOutputBoundary,
    ICreateRoutineCreationRequestResponse,
} from "../src/application/use-cases/routine-creation-requests/create-routine-creation-request/create-routine-creation-request-boundaries.js";
import { CreateRoutineCreationRequestInteractor } from "../src/application/use-cases/routine-creation-requests/create-routine-creation-request/create-routine-creation-request-interactor.js";
import type {
    IListRoutineCreationRequestsOutputBoundary,
    IListRoutineCreationRequestsResponse,
} from "../src/application/use-cases/routine-creation-requests/list-routine-creation-requests/list-routine-creation-requests-boundaries.js";
import { ListRoutineCreationRequestsInteractor } from "../src/application/use-cases/routine-creation-requests/list-routine-creation-requests/list-routine-creation-requests-interactor.js";
import type {
    IUpdateRoutineCreationRequestStateOutputBoundary,
    IUpdateRoutineCreationRequestStateResponse,
} from "../src/application/use-cases/routine-creation-requests/update-routine-creation-request-state/update-routine-creation-request-state-boundaries.js";
import { UpdateRoutineCreationRequestStateInteractor } from "../src/application/use-cases/routine-creation-requests/update-routine-creation-request-state/update-routine-creation-request-state-interactor.js";
import type {
    IRoutineCreationRequest,
    RoutineCreationRequestState,
} from "../src/domain/entities/routine-creation-requests/routine-creation-request.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import { RoutineCreationRequestPolicy } from "../src/domain/policies/routine-creation-requests/routine-creation-request-policy.js";
import { listRoutineCreationRequestsQuerySchema } from "../src/interfaces/validators/routine-creation-requests/routine-creation-request-schemas.js";

const admin: IUserActor = { idUser: 1, role: "ADMIN" };
const headTrainer: IUserActor = { idUser: 6, role: "HEAD_TRAINER" };
const otherHeadTrainer: IUserActor = { idUser: 13, role: "HEAD_TRAINER" };
const trainer: IUserActor = { idUser: 7, role: "TRAINER" };
const client: IUserActor = { idUser: 9, role: "CLIENT" };

const makeRequest = (
    overrides: Partial<IRoutineCreationRequest> = {},
): IRoutineCreationRequest => ({
    id: 1,
    headTrainerId: 6,
    headTrainerName: "Satoru Gojo",
    message: "Rutina de fuerza",
    programs: [{ id: 1, name: "Hipertrofia inicial" }],
    state: "PENDIENTE",
    date: new Date("2026-12-12T00:00:00.000Z"),
    ...overrides,
});

class FakeRoutineCreationRequests implements IRoutineCreationRequestGateway {
    programs: IProgramStatus[] = [
        { id: 1, name: "Hipertrofia inicial", active: true },
        { id: 2, name: "Fuerza avanzada", active: true },
    ];
    requests: IRoutineCreationRequest[] = [];
    validationPrograms = new Set<number>([1, 2]);
    generationPrograms = new Set<number>([1, 2]);
    lastFilters: IRoutineCreationRequestFilters | undefined;
    private nextId = 1;

    findPrograms(programIds: readonly number[]): Promise<IProgramStatus[]> {
        return Promise.resolve(
            this.programs.filter((program) => programIds.includes(program.id)),
        );
    }

    hasValidationPermissionInAll(
        _headTrainerId: number,
        programIds: readonly number[],
    ): Promise<boolean> {
        return Promise.resolve(
            programIds.every((id) => this.validationPrograms.has(id)),
        );
    }

    hasGenerationPermissionInAll(
        _trainerId: number,
        programIds: readonly number[],
    ): Promise<boolean> {
        return Promise.resolve(
            programIds.every((id) => this.generationPrograms.has(id)),
        );
    }

    create(
        headTrainerId: number,
        message: string,
        programIds: readonly number[],
        date: Date,
    ): Promise<IRoutineCreationRequest> {
        const created = makeRequest({
            id: this.nextId++,
            headTrainerId,
            headTrainerName: "Satoru Gojo",
            message,
            programs: programIds.map((id) => ({
                id,
                name:
                    this.programs.find((program) => program.id === id)?.name ??
                    `Programa ${id}`,
            })),
            date,
        });
        this.requests.push(created);
        return Promise.resolve(created);
    }

    findVisible(
        _actor: IUserActor,
        filters: IRoutineCreationRequestFilters,
    ): Promise<IRoutineCreationRequest[]> {
        this.lastFilters = filters;
        return Promise.resolve(this.requests);
    }

    findById(id: number): Promise<IRoutineCreationRequest | null> {
        return Promise.resolve(
            this.requests.find((request) => request.id === id) ?? null,
        );
    }

    changeState(
        id: number,
        expectedState: RoutineCreationRequestState,
        newState: RoutineCreationRequestState,
    ): Promise<IRoutineCreationRequest | null> {
        const request = this.requests.find((item) => item.id === id);
        if (request === undefined || request.state !== expectedState) {
            return Promise.resolve(null);
        }
        const updated = { ...request, state: newState };
        this.requests = this.requests.map((item) =>
            item.id === id ? updated : item,
        );
        return Promise.resolve(updated);
    }
}

class CreateOutput implements ICreateRoutineCreationRequestOutputBoundary {
    success: ICreateRoutineCreationRequestResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(response: ICreateRoutineCreationRequestResponse): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

class ListOutput implements IListRoutineCreationRequestsOutputBoundary {
    success: IListRoutineCreationRequestsResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(response: IListRoutineCreationRequestsResponse): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

class UpdateOutput
    implements IUpdateRoutineCreationRequestStateOutputBoundary
{
    success: IUpdateRoutineCreationRequestStateResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(
        response: IUpdateRoutineCreationRequestStateResponse,
    ): void {
        this.success = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

const policy = new RoutineCreationRequestPolicy();

describe("CreateRoutineCreationRequestInteractor", () => {
    test("solo un jefe de sala puede crear la solicitud", async () => {
        const gateway = new FakeRoutineCreationRequests();
        const output = new CreateOutput();
        await new CreateRoutineCreationRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: trainer, message: "Rutina", programIds: [1] },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
        );
    });

    test("rechaza un programa inexistente", async () => {
        const gateway = new FakeRoutineCreationRequests();
        const output = new CreateOutput();
        await new CreateRoutineCreationRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: headTrainer, message: "Rutina", programIds: [1, 99] },
            output,
        );
        assert.equal(output.failure?.code, "PROGRAM_NOT_FOUND");
    });

    test("rechaza un programa inactivo", async () => {
        const gateway = new FakeRoutineCreationRequests();
        gateway.programs[0] = { id: 1, name: "Hipertrofia inicial", active: false };
        const output = new CreateOutput();
        await new CreateRoutineCreationRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: headTrainer, message: "Rutina", programIds: [1] },
            output,
        );
        assert.equal(output.failure?.code, "PROGRAM_INACTIVE");
    });

    test("exige permiso de validación en todos los programas", async () => {
        const gateway = new FakeRoutineCreationRequests();
        gateway.validationPrograms = new Set([1]);
        const output = new CreateOutput();
        await new CreateRoutineCreationRequestInteractor(
            gateway,
            policy,
        ).execute(
            { actor: headTrainer, message: "Rutina", programIds: [1, 2] },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
        );
    });

    test("crea la solicitud, recorta el mensaje y elimina ids duplicados", async () => {
        const gateway = new FakeRoutineCreationRequests();
        const output = new CreateOutput();
        await new CreateRoutineCreationRequestInteractor(
            gateway,
            policy,
        ).execute(
            {
                actor: headTrainer,
                message: "  Necesitamos una rutina  ",
                programIds: [1, 1, 2],
            },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.headTrainerId, 6);
        assert.equal(output.success?.request.headTrainerName, "Satoru Gojo");
        assert.equal(
            output.success?.request.message,
            "Necesitamos una rutina",
        );
        assert.deepEqual(
            output.success?.request.programs.map((program) => program.id),
            [1, 2],
        );
        assert.equal(output.success?.request.state, "PENDIENTE");
    });
});

describe("ListRoutineCreationRequestsInteractor", () => {
    test("un cliente no puede consultar el listado", async () => {
        const gateway = new FakeRoutineCreationRequests();
        const output = new ListOutput();
        await new ListRoutineCreationRequestsInteractor(
            gateway,
            policy,
        ).execute({ actor: client }, output);
        assert.equal(
            output.failure?.code,
            "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
        );
    });

    test("convierte el día en rango y reenvía todos los filtros", async () => {
        const gateway = new FakeRoutineCreationRequests();
        gateway.requests = [makeRequest()];
        const output = new ListOutput();
        await new ListRoutineCreationRequestsInteractor(
            gateway,
            policy,
        ).execute(
            {
                actor: admin,
                search: "gojo",
                headTrainerName: "Satoru",
                message: "fuerza",
                programName: "Hipertrofia",
                state: "PENDIENTE",
                dateFrom: "2026-12-01",
                dateTo: "2026-12-12",
                sortBy: "headTrainerName",
                sortOrder: "asc",
            },
            output,
        );
        assert.equal(gateway.lastFilters?.search, "gojo");
        assert.equal(gateway.lastFilters?.headTrainerName, "Satoru");
        assert.equal(gateway.lastFilters?.message, "fuerza");
        assert.equal(gateway.lastFilters?.programName, "Hipertrofia");
        assert.equal(gateway.lastFilters?.state, "PENDIENTE");
        assert.equal(
            gateway.lastFilters?.dateRange?.from?.toISOString(),
            "2026-12-01T00:00:00.000Z",
        );
        assert.equal(
            gateway.lastFilters?.dateRange?.to?.toISOString(),
            "2026-12-13T00:00:00.000Z",
        );
        assert.equal(gateway.lastFilters?.sortBy, "headTrainerName");
        assert.equal(gateway.lastFilters?.sortOrder, "asc");
        assert.equal(output.success?.requests.length, 1);
    });

    test("convierte date en un rango diario", async () => {
        const gateway = new FakeRoutineCreationRequests();
        const output = new ListOutput();
        await new ListRoutineCreationRequestsInteractor(
            gateway,
            policy,
        ).execute({ actor: admin, date: "2026-12-12" }, output);
        assert.equal(
            gateway.lastFilters?.date?.gte.toISOString(),
            "2026-12-12T00:00:00.000Z",
        );
        assert.equal(
            gateway.lastFilters?.date?.lt.toISOString(),
            "2026-12-13T00:00:00.000Z",
        );
    });
});

describe("UpdateRoutineCreationRequestStateInteractor", () => {
    const setup = (request = makeRequest()) => {
        const gateway = new FakeRoutineCreationRequests();
        gateway.requests = [request];
        const interactor = new UpdateRoutineCreationRequestStateInteractor(
            gateway,
            policy,
        );
        return { gateway, interactor };
    };

    test("la solicitud inexistente devuelve NOT_FOUND", async () => {
        const { interactor } = setup();
        const output = new UpdateOutput();
        await interactor.execute(
            { actor: admin, requestId: 99, state: "ACEPTADA" },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_CREATION_REQUEST_NOT_FOUND",
        );
    });

    test("una solicitud ya resuelta no admite otra transición", async () => {
        const { interactor } = setup(makeRequest({ state: "ACEPTADA" }));
        const output = new UpdateOutput();
        await interactor.execute(
            { actor: admin, requestId: 1, state: "CANCELADA" },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_CREATION_REQUEST_INVALID_TRANSITION",
        );
    });

    test("el jefe de sala creador puede cancelar su solicitud", async () => {
        const { interactor } = setup();
        const output = new UpdateOutput();
        await interactor.execute(
            { actor: headTrainer, requestId: 1, state: "CANCELADA" },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.state, "CANCELADA");
    });

    test("otro jefe de sala no puede cancelar la solicitud", async () => {
        const { interactor } = setup();
        const output = new UpdateOutput();
        await interactor.execute(
            { actor: otherHeadTrainer, requestId: 1, state: "CANCELADA" },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
        );
    });

    test("un entrenador no puede cancelar la solicitud", async () => {
        const { interactor } = setup();
        const output = new UpdateOutput();
        await interactor.execute(
            { actor: trainer, requestId: 1, state: "CANCELADA" },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
        );
    });

    test("el admin puede cancelar cualquier solicitud", async () => {
        const { interactor } = setup();
        const output = new UpdateOutput();
        await interactor.execute(
            { actor: admin, requestId: 1, state: "CANCELADA" },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.state, "CANCELADA");
    });

    test("un entrenador sin permiso de generación no puede aceptar", async () => {
        const { gateway, interactor } = setup(
            makeRequest({
                programs: [
                    { id: 1, name: "Hipertrofia inicial" },
                    { id: 2, name: "Fuerza avanzada" },
                ],
            }),
        );
        gateway.generationPrograms = new Set([1]);
        const output = new UpdateOutput();
        await interactor.execute(
            { actor: trainer, requestId: 1, state: "ACEPTADA" },
            output,
        );
        assert.equal(
            output.failure?.code,
            "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
        );
    });

    test("un entrenador con permiso en todos los programas puede aceptar", async () => {
        const { interactor } = setup();
        const output = new UpdateOutput();
        await interactor.execute(
            { actor: trainer, requestId: 1, state: "ACEPTADA" },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.state, "ACEPTADA");
    });

    test("el admin puede aceptar sin permisos de generación", async () => {
        const { gateway, interactor } = setup();
        gateway.generationPrograms = new Set();
        const output = new UpdateOutput();
        await interactor.execute(
            { actor: admin, requestId: 1, state: "ACEPTADA" },
            output,
        );
        assert.equal(output.failure, undefined);
        assert.equal(output.success?.request.state, "ACEPTADA");
    });
});

describe("listRoutineCreationRequestsQuerySchema", () => {
    test("date no puede combinarse con dateFrom/dateTo", () => {
        assert.equal(
            listRoutineCreationRequestsQuerySchema.safeParse({
                date: "2026-12-12",
                dateFrom: "2026-12-01",
            }).success,
            false,
        );
        assert.equal(
            listRoutineCreationRequestsQuerySchema.safeParse({
                date: "2026-12-12",
            }).success,
            true,
        );
    });

    test("dateFrom no puede ser posterior a dateTo", () => {
        assert.equal(
            listRoutineCreationRequestsQuerySchema.safeParse({
                dateFrom: "2026-12-20",
                dateTo: "2026-12-01",
            }).success,
            false,
        );
    });

    test("no admite ids como campos de orden", () => {
        for (const field of ["id", "headTrainerId", "programId"]) {
            assert.equal(
                listRoutineCreationRequestsQuerySchema.safeParse({
                    sortBy: field,
                }).success,
                false,
            );
        }
    });

    test("admite todos los campos visibles como orden", () => {
        for (const field of [
            "headTrainerName",
            "message",
            "programName",
            "state",
            "date",
        ]) {
            assert.equal(
                listRoutineCreationRequestsQuerySchema.safeParse({ sortBy: field })
                    .success,
                true,
            );
        }
    });
});
