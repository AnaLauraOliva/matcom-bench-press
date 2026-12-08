import type { PrismaClient } from "../infrastructure/database/prisma/prisma-client.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";
import type { IRoutineGateway } from "../application/gateways/routine-gateway.js";
import { ProgramAccessPolicy } from "../domain/policies/program-access-policy.js";
import { ProgramGatewayImpl } from "../interfaces/gateways/program-gateway-impl.js";
import { PrismaProgramDataSource } from "../infrastructure/database/prisma/prisma-program-data-source.js";
import { ProgramAccessChecker } from "../application/services/program-access-checker.js";
import { ListProgramsInteractor } from "../application/use-cases/list-programs/list-programs-interactor.js";
import { ListProgramRoutinesInteractor } from "../application/use-cases/list-program-routines/list-program-routines-interactor.js";
import { ListProgramsController } from "../interfaces/controllers/list-programs-controller.js";
import { ListProgramRoutinesController } from "../interfaces/controllers/list-program-routines-controller.js";

export interface IProgramModuleDependencies {
    readonly prisma: PrismaClient;
    readonly sessions: SessionResolver;
    readonly routines: IRoutineGateway;
}

export function createProgramControllers({
    prisma,
    sessions,
    routines,
}: IProgramModuleDependencies) {
    const policy = new ProgramAccessPolicy();
    const programs = new ProgramGatewayImpl(
        new PrismaProgramDataSource(prisma),
    );
    const accessChecker = new ProgramAccessChecker(programs, policy);
    const listPrograms = new ListProgramsInteractor(programs, policy);
    const listProgramRoutines = new ListProgramRoutinesInteractor(
        accessChecker,
        routines,
    );

    return {
        listPrograms: new ListProgramsController(sessions, listPrograms),
        listProgramRoutines: new ListProgramRoutinesController(
            sessions,
            listProgramRoutines,
        ),
    };
}
