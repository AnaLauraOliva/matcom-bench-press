import type { PrismaClient } from "../infrastructure/database/prisma/prisma-client.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";
import { AdminAccessPolicy } from "../domain/policies/admin-access-policy.js";
import { ClientAccessPolicy } from "../domain/policies/client-access-policy.js";
import { ProgramAccessPolicy } from "../domain/policies/program-access-policy.js";
import { TrainerAccessPolicy } from "../domain/policies/trainer-access-policy.js";
import { ProgramAccessChecker } from "../application/services/program-access-checker.js";
import { ChangeEnrollmentStateInteractor } from "../application/use-cases/change-enrollment-state/change-enrollment-state-interactor.js";
import { ListAdminsInteractor } from "../application/use-cases/list-admins/list-admins-interactor.js";
import { ListClientProgramsInteractor } from "../application/use-cases/list-client-programs/list-client-programs-interactor.js";
import { ListClientsInteractor } from "../application/use-cases/list-clients/list-clients-interactor.js";
import { ListTrainerProgramsInteractor } from "../application/use-cases/list-trainer-programs/list-trainer-programs-interactor.js";
import { ListTrainersInteractor } from "../application/use-cases/list-trainers/list-trainers-interactor.js";
import { PrismaAdminDataSource } from "../infrastructure/database/prisma/prisma-admin-data-source.js";
import { PrismaClientDataSource } from "../infrastructure/database/prisma/prisma-client-data-source.js";
import { PrismaEnrollmentRequestDataSource } from "../infrastructure/database/prisma/prisma-enrollment-request-data-source.js";
import { PrismaProgramDataSource } from "../infrastructure/database/prisma/prisma-program-data-source.js";
import { PrismaTrainerDataSource } from "../infrastructure/database/prisma/prisma-trainer-data-source.js";
import { ChangeEnrollmentStateController } from "../interfaces/controllers/change-enrollment-state-controller.js";
import { ListAdminsController } from "../interfaces/controllers/list-admins-controller.js";
import { ListClientProgramsController } from "../interfaces/controllers/list-client-programs-controller.js";
import { ListClientsController } from "../interfaces/controllers/list-clients-controller.js";
import { ListTrainerProgramsController } from "../interfaces/controllers/list-trainer-programs-controller.js";
import { ListTrainersController } from "../interfaces/controllers/list-trainers-controller.js";
import { AdminGatewayImpl } from "../interfaces/gateways/admin-gateway-impl.js";
import { ClientGatewayImpl } from "../interfaces/gateways/client-gateway-impl.js";
import { EnrollmentRequestGatewayImpl } from "../interfaces/gateways/enrollment-request-gateway-impl.js";
import { ProgramGatewayImpl } from "../interfaces/gateways/program-gateway-impl.js";
import { TrainerGatewayImpl } from "../interfaces/gateways/trainer-gateway-impl.js";

export interface IPeopleModuleDependencies {
    readonly prisma: PrismaClient;
    readonly sessions: SessionResolver;
}

// Cableado de la gestión de administradores, entrenadores y clientes
export function createPeopleControllers({ prisma, sessions }: IPeopleModuleDependencies) {
    const admins = new AdminGatewayImpl(new PrismaAdminDataSource(prisma));
    const trainers = new TrainerGatewayImpl(new PrismaTrainerDataSource(prisma));
    const clients = new ClientGatewayImpl(new PrismaClientDataSource(prisma));
    const enrollmentRequests = new EnrollmentRequestGatewayImpl(
        new PrismaEnrollmentRequestDataSource(prisma),
    );
    const adminPolicy = new AdminAccessPolicy();
    const trainerPolicy = new TrainerAccessPolicy();
    const clientPolicy = new ClientAccessPolicy();
    // Para comprobar el acceso al programa cuando se filtra por programId
    const programAccess = new ProgramAccessChecker(
        new ProgramGatewayImpl(new PrismaProgramDataSource(prisma)),
        new ProgramAccessPolicy(),
    );

    return {
        listAdmins: new ListAdminsController(
            sessions,
            new ListAdminsInteractor(admins, adminPolicy),
        ),
        listTrainers: new ListTrainersController(
            sessions,
            new ListTrainersInteractor(trainers, trainerPolicy, programAccess),
        ),
        listTrainerPrograms: new ListTrainerProgramsController(
            sessions,
            new ListTrainerProgramsInteractor(trainers, trainerPolicy),
        ),
        listClients: new ListClientsController(
            sessions,
            new ListClientsInteractor(clients, clientPolicy, programAccess),
        ),
        listClientPrograms: new ListClientProgramsController(
            sessions,
            new ListClientProgramsInteractor(clients, clientPolicy),
        ),
        changeEnrollmentState: new ChangeEnrollmentStateController(
            sessions,
            new ChangeEnrollmentStateInteractor(
                clients,
                enrollmentRequests,
                clientPolicy,
            ),
        ),
    };
}
