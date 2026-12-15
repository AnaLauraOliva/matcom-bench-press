import type { SessionResolver } from "../interfaces/http/session-resolver.js";
import { RoutineAssignmentRequestPolicy } from "../domain/policies/routine-assignment-request-policy.js";
import { CreateRoutineAssignmentRequestInteractor } from "../application/use-cases/create-routine-assignment-request/create-routine-assignment-request-interactor.js";
import { ListRoutineAssignmentRequestsInteractor } from "../application/use-cases/list-routine-assignment-requests/list-routine-assignment-requests-interactor.js";
import { DeleteRoutineAssignmentRequestInteractor } from "../application/use-cases/delete-routine-assignment-request/delete-routine-assignment-request-interactor.js";
import { ListRequestableRoutinesInteractor } from "../application/use-cases/list-requestable-routines/list-requestable-routines-interactor.js";
import { CreateRoutineAssignmentRequestController } from "../interfaces/controllers/create-routine-assignment-request-controller.js";
import { ListRoutineAssignmentRequestsController } from "../interfaces/controllers/list-routine-assignment-requests-controller.js";
import { DeleteRoutineAssignmentRequestController } from "../interfaces/controllers/delete-routine-assignment-request-controller.js";
import { ListRequestableRoutinesController } from "../interfaces/controllers/list-requestable-routines-controller.js";
import type { IRoutineAssignmentRequestGateway } from "../application/gateways/routine-assignment-request-gateway.js";

export interface IRoutineAssignmentRequestModuleDependencies {
    readonly requests: IRoutineAssignmentRequestGateway;
    readonly sessions: SessionResolver;
}

// Composición del módulo de solicitudes de asignación de rutinas.
export function createRoutineAssignmentRequestControllers({
    requests,
    sessions,
}: IRoutineAssignmentRequestModuleDependencies) {
    const policy = new RoutineAssignmentRequestPolicy();

    const createRequest = new CreateRoutineAssignmentRequestInteractor(
        requests,
        policy,
    );
    const listRequests = new ListRoutineAssignmentRequestsInteractor(
        requests,
        policy,
    );
    const deleteRequest = new DeleteRoutineAssignmentRequestInteractor(
        requests,
        policy,
    );
    const listRequestableRoutines = new ListRequestableRoutinesInteractor(
        requests,
        policy,
    );

    return {
        createRoutineAssignmentRequest:
            new CreateRoutineAssignmentRequestController(
                sessions,
                createRequest,
            ),
        listRoutineAssignmentRequests:
            new ListRoutineAssignmentRequestsController(
                sessions,
                listRequests,
            ),
        deleteRoutineAssignmentRequest:
            new DeleteRoutineAssignmentRequestController(
                sessions,
                deleteRequest,
            ),
        listRequestableRoutines:
            new ListRequestableRoutinesController(
                sessions,
                listRequestableRoutines,
            ),
    };
}
