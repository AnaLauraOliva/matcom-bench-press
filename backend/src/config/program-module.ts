import type { PrismaClient } from "../infrastructure/database/prisma/prisma-client.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";
import type { IRoutineGateway } from "../application/gateways/routine-gateway.js";
import { ProgramAccessPolicy } from "../domain/policies/program-access-policy.js";
import { ProgramGatewayImpl } from "../interfaces/gateways/program-gateway-impl.js";
import { ProgramManagementGatewayImpl } from "../interfaces/gateways/program-management-gateway-impl.js";
import { PrismaProgramDataSource } from "../infrastructure/database/prisma/prisma-program-data-source.js";
import { PrismaProgramManagementDataSource } from "../infrastructure/database/prisma/prisma-program-management-data-source.js";
import { PrismaProgramExerciseUsageDataSource } from "../infrastructure/database/prisma/prisma-program-exercise-usage-data-source.js";
import { ProgramExerciseUsageGatewayImpl } from "../interfaces/gateways/program-exercise-usage-gateway-impl.js";
import { ExerciseUsageAnalyzer } from "../domain/services/exercise-usage-analyzer.js";
import { GetProgramTopExercisesInteractor } from "../application/use-cases/get-program-top-exercises/get-program-top-exercises-interactor.js";
import { GetProgramTopExercisesController } from "../interfaces/controllers/get-program-top-exercises-controller.js";
import { ProgramAccessChecker } from "../application/services/program-access-checker.js";
import { ProgramDetailLoader } from "../application/services/program-detail-loader.js";
import { ListProgramsInteractor } from "../application/use-cases/list-programs/list-programs-interactor.js";
import { ListProgramRoutinesInteractor } from "../application/use-cases/list-program-routines/list-program-routines-interactor.js";
import { GetProgramInteractor } from "../application/use-cases/get-program/get-program-interactor.js";
import { CreateProgramInteractor } from "../application/use-cases/create-program/create-program-interactor.js";
import { UpdateProgramInteractor } from "../application/use-cases/update-program/update-program-interactor.js";
import { SetTrainerPermissionsInteractor } from "../application/use-cases/set-trainer-permissions/set-trainer-permissions-interactor.js";
import { EnrollClientInteractor } from "../application/use-cases/enroll-client/enroll-client-interactor.js";
import { ListMuscleGroupsInteractor } from "../application/use-cases/list-muscle-groups/list-muscle-groups-interactor.js";
import { ListProgramsController } from "../interfaces/controllers/list-programs-controller.js";
import { ListProgramRoutinesController } from "../interfaces/controllers/list-program-routines-controller.js";
import { GetProgramController } from "../interfaces/controllers/get-program-controller.js";
import { CreateProgramController } from "../interfaces/controllers/create-program-controller.js";
import { UpdateProgramController } from "../interfaces/controllers/update-program-controller.js";
import { SetTrainerPermissionsController } from "../interfaces/controllers/set-trainer-permissions-controller.js";
import { EnrollClientController } from "../interfaces/controllers/enroll-client-controller.js";
import { ListMuscleGroupsController } from "../interfaces/controllers/list-muscle-groups-controller.js";

export interface IProgramModuleDependencies {
    readonly prisma: PrismaClient;
    readonly sessions: SessionResolver;
    readonly routines: IRoutineGateway;
}

// Composición del módulo de programas: ensambla gateways, casos de uso y controladores
export function createProgramControllers({
    prisma,
    sessions,
    routines,
}: IProgramModuleDependencies) {
    const policy = new ProgramAccessPolicy();
    const programs = new ProgramGatewayImpl(
        new PrismaProgramDataSource(prisma),
    );
    const management = new ProgramManagementGatewayImpl(
        new PrismaProgramManagementDataSource(prisma),
    );
    const accessChecker = new ProgramAccessChecker(programs, policy);
    const detailLoader = new ProgramDetailLoader(accessChecker, management);

    const exerciseUsage = new ProgramExerciseUsageGatewayImpl( 
        new PrismaProgramExerciseUsageDataSource(prisma),
    );
    const getProgramTopExercises = new GetProgramTopExercisesInteractor( 
        accessChecker,
        exerciseUsage,
        new ExerciseUsageAnalyzer(),
    );

    const listPrograms = new ListProgramsInteractor(programs, policy);
    const listProgramRoutines = new ListProgramRoutinesInteractor(
        accessChecker,
        routines,
    );
    const getProgram = new GetProgramInteractor(detailLoader);
    const createProgram = new CreateProgramInteractor(management, policy, detailLoader);
    const updateProgram = new UpdateProgramInteractor(management, policy, detailLoader);
    const setTrainerPermissions = new SetTrainerPermissionsInteractor(management, policy, accessChecker);
    const enrollClient = new EnrollClientInteractor(management, policy, accessChecker);

    return {
        listPrograms: new ListProgramsController(sessions, listPrograms),
        listProgramRoutines: new ListProgramRoutinesController(
            sessions,
            listProgramRoutines,
        ),
        getProgram: new GetProgramController(sessions, getProgram),
        createProgram: new CreateProgramController(sessions, createProgram),
        updateProgram: new UpdateProgramController(sessions, updateProgram),
        setTrainerPermissions: new SetTrainerPermissionsController(sessions, setTrainerPermissions),
        enrollClient: new EnrollClientController(sessions, enrollClient),
        getProgramTopExercises: new GetProgramTopExercisesController(
            sessions,
            getProgramTopExercises,
        ),
    };
}
