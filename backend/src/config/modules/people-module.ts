import type { PrismaClient } from "../../infrastructure/database/prisma/prisma-client.js";
import type { SessionResolver } from "../../interfaces/http/session-resolver.js";
import { ClientAccessPolicy } from "../../domain/policies/clients/client-access-policy.js";
import { ProgramAccessPolicy } from "../../domain/policies/programs/program-access-policy.js";
import { TrainerAccessPolicy } from "../../domain/policies/trainers/trainer-access-policy.js";
import { ProgramAccessChecker } from "../../application/services/programs/program-access-checker.js";
import { ChangeEnrollmentStateInteractor } from "../../application/use-cases/enrollments/change-enrollment-state/change-enrollment-state-interactor.js";
import { ListClientProgramsInteractor } from "../../application/use-cases/programs/list-client-programs/list-client-programs-interactor.js";
import { ListClientsInteractor } from "../../application/use-cases/clients/list-clients/list-clients-interactor.js";
import { ListTrainerProgramsInteractor } from "../../application/use-cases/programs/list-trainer-programs/list-trainer-programs-interactor.js";
import { ListTrainersInteractor } from "../../application/use-cases/trainers/list-trainers/list-trainers-interactor.js";
import { PrismaClientDataSource } from "../../infrastructure/database/prisma/clients/prisma-client-data-source.js";
import { PrismaEnrollmentRequestDataSource } from "../../infrastructure/database/prisma/enrollments/prisma-enrollment-request-data-source.js";
import { PrismaProgramDataSource } from "../../infrastructure/database/prisma/programs/prisma-program-data-source.js";
import { PrismaTrainerDataSource } from "../../infrastructure/database/prisma/trainers/prisma-trainer-data-source.js";
import { ChangeEnrollmentStateController } from "../../interfaces/controllers/enrollments/change-enrollment-state-controller.js";
import { ListClientProgramsController } from "../../interfaces/controllers/programs/list-client-programs-controller.js";
import { ListClientsController } from "../../interfaces/controllers/clients/list-clients-controller.js";
import { ListTrainerProgramsController } from "../../interfaces/controllers/programs/list-trainer-programs-controller.js";
import { ListTrainersController } from "../../interfaces/controllers/trainers/list-trainers-controller.js";
import { ClientGatewayImpl } from "../../interfaces/gateways/clients/client-gateway-impl.js";
import { EnrollmentRequestGatewayImpl } from "../../interfaces/gateways/enrollments/enrollment-request-gateway-impl.js";
import { ProgramGatewayImpl } from "../../interfaces/gateways/programs/program-gateway-impl.js";
import { TrainerGatewayImpl } from "../../interfaces/gateways/trainers/trainer-gateway-impl.js";

export interface IPeopleModuleDependencies {
    readonly prisma: PrismaClient;
    readonly sessions: SessionResolver;
}

// Cableado de la gestión de administradores, entrenadores y clientes
export function createPeopleControllers({ prisma, sessions }: IPeopleModuleDependencies) {
    const trainers = new TrainerGatewayImpl(new PrismaTrainerDataSource(prisma));
    const clients = new ClientGatewayImpl(new PrismaClientDataSource(prisma));
    const enrollmentRequests = new EnrollmentRequestGatewayImpl(
        new PrismaEnrollmentRequestDataSource(prisma),
    );
    const trainerPolicy = new TrainerAccessPolicy();
    const clientPolicy = new ClientAccessPolicy();
    // Para comprobar el acceso al programa cuando se filtra por programId
    const programAccess = new ProgramAccessChecker(
        new ProgramGatewayImpl(new PrismaProgramDataSource(prisma)),
        new ProgramAccessPolicy(),
    );

    return {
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
