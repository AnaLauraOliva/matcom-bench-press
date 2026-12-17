import type { IAssignableClientGateway } from "../../application/gateways/assignments/assignable-client-gateway.js";
import type { IRoutineAssignmentGateway } from "../../application/gateways/assignments/routine-assignment-gateway.js";
import type { IRoutineGateway } from "../../application/gateways/routines/routine-gateway.js";
import { RoutineAccessChecker } from "../../application/services/routines/routine-access-checker.js";
import { CreateAdjustmentRequestInteractor } from "../../application/use-cases/adjustments/create-adjustment-request/create-adjustment-request-interactor.js";
import { GetAdjustmentRequestInteractor } from "../../application/use-cases/adjustments/get-adjustment-request/get-adjustment-request-interactor.js";
import { ListAdjustmentRequestsInteractor } from "../../application/use-cases/adjustments/list-adjustment-requests/list-adjustment-requests-interactor.js";
import { ListAdjustmentTrainersInteractor } from "../../application/use-cases/adjustments/list-adjustment-trainers/list-adjustment-trainers-interactor.js";
import { UpdateAdjustmentRequestStateInteractor } from "../../application/use-cases/adjustments/update-adjustment-request-state/update-adjustment-request-state-interactor.js";
import { AdjustmentRequestPolicy } from "../../domain/policies/adjustments/adjustment-request-policy.js";
import { RoutineAccessPolicy } from "../../domain/policies/routines/routine-access-policy.js";
import { RoutineAssignmentPolicy } from "../../domain/policies/assignments/routine-assignment-policy.js";
import { PrismaAdjustmentRequestDataSource } from "../../infrastructure/database/prisma/adjustments/prisma-adjustment-request-data-source.js";
import type { PrismaClient } from "../../infrastructure/database/prisma/prisma-client.js";
import { CreateAdjustmentRequestController } from "../../interfaces/controllers/adjustments/create-adjustment-request-controller.js";
import { GetAdjustmentRequestController } from "../../interfaces/controllers/adjustments/get-adjustment-request-controller.js";
import { ListAdjustmentRequestsController } from "../../interfaces/controllers/adjustments/list-adjustment-requests-controller.js";
import { ListAdjustmentTrainersController } from "../../interfaces/controllers/adjustments/list-adjustment-trainers-controller.js";
import { UpdateAdjustmentRequestStateController } from "../../interfaces/controllers/adjustments/update-adjustment-request-state-controller.js";
import { AdjustmentRequestGatewayImpl } from "../../interfaces/gateways/adjustments/adjustment-request-gateway-impl.js";
import type { SessionResolver } from "../../interfaces/http/session-resolver.js";

export interface IAdjustmentRequestModuleDependencies {
    readonly prisma: PrismaClient;
    readonly routines: IRoutineGateway;
    readonly routineAssignments: IRoutineAssignmentGateway;
    readonly assignableClients: IAssignableClientGateway;
    readonly sessions: SessionResolver;
}

// Cableado de solicitudes de ajuste de rutinas y entrenadores elegibles.
export function createAdjustmentRequestControllers({
    prisma,
    routines,
    routineAssignments,
    assignableClients,
    sessions,
}: IAdjustmentRequestModuleDependencies) {
    const adjustmentPolicy = new AdjustmentRequestPolicy();
    const routineAccessPolicy = new RoutineAccessPolicy();
    const assignmentPolicy = new RoutineAssignmentPolicy();

    const routineAccessChecker = new RoutineAccessChecker(
        routines,
        routineAccessPolicy,
    );
    const adjustmentRequests = new AdjustmentRequestGatewayImpl(
        new PrismaAdjustmentRequestDataSource(prisma),
    );

    return {
        listAdjustmentTrainers: new ListAdjustmentTrainersController(
            sessions,
            new ListAdjustmentTrainersInteractor(
                routineAccessChecker,
                adjustmentRequests,
            ),
        ),
        createAdjustmentRequest: new CreateAdjustmentRequestController(
            sessions,
            new CreateAdjustmentRequestInteractor(
                adjustmentRequests,
                assignableClients,
                routineAssignments,
                routineAccessChecker,
                adjustmentPolicy,
            ),
        ),
        listAdjustmentRequests: new ListAdjustmentRequestsController(
            sessions,
            new ListAdjustmentRequestsInteractor(
                adjustmentRequests,
                adjustmentPolicy,
            ),
        ),
        getAdjustmentRequest: new GetAdjustmentRequestController(
            sessions,
            new GetAdjustmentRequestInteractor(
                adjustmentRequests,
                adjustmentPolicy,
            ),
        ),
        updateAdjustmentRequestState: new UpdateAdjustmentRequestStateController(
            sessions,
            new UpdateAdjustmentRequestStateInteractor(
                adjustmentRequests,
                routineAccessChecker,
                adjustmentPolicy,
                assignmentPolicy,
            ),
        ),
    };
}
