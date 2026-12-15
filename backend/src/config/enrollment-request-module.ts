import type { PrismaClient } from "../infrastructure/database/prisma/prisma-client.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";
import { EnrollmentRequestPolicy } from "../domain/policies/enrollment-request-policy.js";
import { PrismaEnrollmentRequestDataSource } from "../infrastructure/database/prisma/prisma-enrollment-request-data-source.js";
import { EnrollmentRequestGatewayImpl } from "../interfaces/gateways/enrollment-request-gateway-impl.js";
import { CreateEnrollmentRequestInteractor } from "../application/use-cases/create-enrollment-request/create-enrollment-request-interactor.js";
import { ListEnrollmentRequestsInteractor } from "../application/use-cases/list-enrollment-requests/list-enrollment-requests-interactor.js";
import { DeleteEnrollmentRequestInteractor } from "../application/use-cases/delete-enrollment-request/delete-enrollment-request-interactor.js";
import { ListActiveProgramsInteractor } from "../application/use-cases/list-active-programs/list-active-programs-interactor.js";
import { CreateEnrollmentRequestController } from "../interfaces/controllers/create-enrollment-request-controller.js";
import { ListEnrollmentRequestsController } from "../interfaces/controllers/list-enrollment-requests-controller.js";
import { ListActiveProgramsController } from "../interfaces/controllers/list-active-programs-controller.js";
import { DeleteEnrollmentRequestController } from "../interfaces/controllers/delete-enrollment-request-controller.js";

export interface IEnrollmentRequestModuleDependencies {
    readonly prisma: PrismaClient;
    readonly sessions: SessionResolver;
}

// Composición del módulo de solicitudes de inscripción a programas.
export function createEnrollmentRequestControllers({
    prisma,
    sessions,
}: IEnrollmentRequestModuleDependencies) {
    const policy = new EnrollmentRequestPolicy();
    const requests = new EnrollmentRequestGatewayImpl(
        new PrismaEnrollmentRequestDataSource(prisma),
    );

    const createRequest = new CreateEnrollmentRequestInteractor(
        requests,
        policy,
    );
    const listRequests = new ListEnrollmentRequestsInteractor(
        requests,
        policy,
    );
    const deleteRequest = new DeleteEnrollmentRequestInteractor(
        requests,
        policy,
    );
    const listActivePrograms = new ListActiveProgramsInteractor(
        requests,
        policy,
    );

    return {
        createEnrollmentRequest: new CreateEnrollmentRequestController(
            sessions,
            createRequest,
        ),
        listEnrollmentRequests: new ListEnrollmentRequestsController(
            sessions,
            listRequests,
        ),
        deleteEnrollmentRequest: new DeleteEnrollmentRequestController(
            sessions,
            deleteRequest,
        ),
        listActivePrograms: new ListActiveProgramsController(
            sessions,
            listActivePrograms,
        ),
    };
}
