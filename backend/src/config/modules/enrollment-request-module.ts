import type { PrismaClient } from "../../infrastructure/database/prisma/prisma-client.js";
import type { SessionResolver } from "../../interfaces/http/session-resolver.js";
import { EnrollmentRequestPolicy } from "../../domain/policies/enrollments/enrollment-request-policy.js";
import { PrismaEnrollmentRequestDataSource } from "../../infrastructure/database/prisma/enrollments/prisma-enrollment-request-data-source.js";
import { EnrollmentRequestGatewayImpl } from "../../interfaces/gateways/enrollments/enrollment-request-gateway-impl.js";
import { CreateEnrollmentRequestInteractor } from "../../application/use-cases/enrollments/create-enrollment-request/create-enrollment-request-interactor.js";
import { ListEnrollmentRequestsInteractor } from "../../application/use-cases/enrollments/list-enrollment-requests/list-enrollment-requests-interactor.js";
import { DeleteEnrollmentRequestInteractor } from "../../application/use-cases/enrollments/delete-enrollment-request/delete-enrollment-request-interactor.js";
import { ListActiveProgramsInteractor } from "../../application/use-cases/programs/list-active-programs/list-active-programs-interactor.js";
import { CreateEnrollmentRequestController } from "../../interfaces/controllers/enrollments/create-enrollment-request-controller.js";
import { ListEnrollmentRequestsController } from "../../interfaces/controllers/enrollments/list-enrollment-requests-controller.js";
import { ListActiveProgramsController } from "../../interfaces/controllers/programs/list-active-programs-controller.js";
import { DeleteEnrollmentRequestController } from "../../interfaces/controllers/enrollments/delete-enrollment-request-controller.js";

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
