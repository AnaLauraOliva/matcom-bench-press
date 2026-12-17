import type { PrismaClient } from "../../infrastructure/database/prisma/prisma-client.js";
import type { SessionResolver } from "../../interfaces/http/session-resolver.js";
import { RoutineCreationRequestPolicy } from "../../domain/policies/routine-creation-requests/routine-creation-request-policy.js";
import { PrismaRoutineCreationRequestDataSource } from "../../infrastructure/database/prisma/routine-creation-requests/prisma-routine-creation-request-data-source.js";
import { RoutineCreationRequestGatewayImpl } from "../../interfaces/gateways/routine-creation-requests/routine-creation-request-gateway-impl.js";
import { CreateRoutineCreationRequestInteractor } from "../../application/use-cases/routine-creation-requests/create-routine-creation-request/create-routine-creation-request-interactor.js";
import { ListRoutineCreationRequestsInteractor } from "../../application/use-cases/routine-creation-requests/list-routine-creation-requests/list-routine-creation-requests-interactor.js";
import { UpdateRoutineCreationRequestStateInteractor } from "../../application/use-cases/routine-creation-requests/update-routine-creation-request-state/update-routine-creation-request-state-interactor.js";
import { CreateRoutineCreationRequestController } from "../../interfaces/controllers/routine-creation-requests/create-routine-creation-request-controller.js";
import { ListRoutineCreationRequestsController } from "../../interfaces/controllers/routine-creation-requests/list-routine-creation-requests-controller.js";
import { UpdateRoutineCreationRequestStateController } from "../../interfaces/controllers/routine-creation-requests/update-routine-creation-request-state-controller.js";

export interface IRoutineCreationRequestModuleDependencies {
    readonly prisma: PrismaClient;
    readonly sessions: SessionResolver;
}

// Composición del módulo de solicitudes para crear rutinas.
export function createRoutineCreationRequestControllers({
    prisma,
    sessions,
}: IRoutineCreationRequestModuleDependencies) {
    const policy = new RoutineCreationRequestPolicy();
    const requests = new RoutineCreationRequestGatewayImpl(
        new PrismaRoutineCreationRequestDataSource(prisma),
    );

    const createRequest = new CreateRoutineCreationRequestInteractor(
        requests,
        policy,
    );
    const listRequests = new ListRoutineCreationRequestsInteractor(
        requests,
        policy,
    );
    const updateRequest = new UpdateRoutineCreationRequestStateInteractor(
        requests,
        policy,
    );

    return {
        createRoutineCreationRequest: new CreateRoutineCreationRequestController(
            sessions,
            createRequest,
        ),
        listRoutineCreationRequests: new ListRoutineCreationRequestsController(
            sessions,
            listRequests,
        ),
        updateRoutineCreationRequestState:
            new UpdateRoutineCreationRequestStateController(
                sessions,
                updateRequest,
            ),
    };
}
