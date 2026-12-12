import { createPrismaClient } from "../infrastructure/database/prisma/prisma-client.js";
import { connectMongo } from "../infrastructure/database/mongo/connect-mongo.js";
import { RoutineConsistencyService } from "../application/services/routine-consistency-service.js";
import { RoutineConsistencyJob } from "../infrastructure/jobs/routine-consistency-job.js";
import { MongoRoutineStructureDataSource } from "../infrastructure/database/mongo/mongo-routine-structure-data-source.js";
import { PrismaAssignableClientDataSource } from "../infrastructure/database/prisma/prisma-assignable-client-data-source.js";
import { PrismaExerciseDataSource } from "../infrastructure/database/prisma/prisma-exercise-data-source.js";
import { PrismaLocationDataSource } from "../infrastructure/database/prisma/prisma-location-data-source.js";
import { PrismaMuscleGroupDataSource } from "../infrastructure/database/prisma/prisma-muscle-group-data-source.js";
import { PrismaValidatorRoutinesDataSource } from "../infrastructure/database/prisma/prisma-validator-routines-data-source.js";
import { PrismaRoutineCompositionDataSource } from "../infrastructure/database/prisma/prisma-routine-composition-data-source.js";
import { PrismaRoutineAssignmentDataSource } from "../infrastructure/database/prisma/prisma-routine-assignment-data-source.js";
import { PrismaRoutineAssignmentRequestDataSource } from "../infrastructure/database/prisma/prisma-routine-assignment-request-data-source.js";
import { PrismaRoutineDataSource } from "../infrastructure/database/prisma/prisma-routine-data-source.js";
import { PrismaTrainingSessionDataSource } from "../infrastructure/database/prisma/prisma-training-session-data-source.js";
import { PrismaUserDataSource } from "../infrastructure/database/prisma/prisma-user-data-source.js";
import { PrismaUserProfileDataSource } from "../infrastructure/database/prisma/prisma-user-profile-data-source.js";
import { AssignableClientGatewayImpl } from "../interfaces/gateways/assignable-client-gateway-impl.js";
import { BcryptPasswordHashGateway } from "../interfaces/gateways/bcrypt-password-hash-gateway.js";
import { CachedRoutineStructureGateway } from "../interfaces/gateways/cached-routine-structure-gateway.js";
import { ExerciseGatewayImpl } from "../interfaces/gateways/exercise-gateway-impl.js";
import { JwtTokenGateway } from "../interfaces/gateways/jwt-token-gateway.js";
import { LocationGatewayImpl } from "../interfaces/gateways/location-gateway-impl.js";
import { MuscleGroupGatewayImpl } from "../interfaces/gateways/muscle-group-gateway-impl.js";
import { ValidatorRoutinesGatewayImpl } from "../interfaces/gateways/validator-routines-gateway-impl.js";
import { RoutineCompositionGatewayImpl } from "../interfaces/gateways/routine-composition-gateway-impl.js";
import { RoutineAssignmentGatewayImpl } from "../interfaces/gateways/routine-assignment-gateway-impl.js";
import { RoutineAssignmentRequestGatewayImpl } from "../interfaces/gateways/routine-assignment-request-gateway-impl.js";
import { RoutineGatewayImpl } from "../interfaces/gateways/routine-gateway-impl.js";
import { RoutineStructureGatewayImpl } from "../interfaces/gateways/routine-structure-gateway-impl.js";
import { TrainingSessionGatewayImpl } from "../interfaces/gateways/training-session-gateway-impl.js";
import { UserGatewayImpl } from "../interfaces/gateways/user-gateway-impl.js";
import { UserProfileGatewayImpl } from "../interfaces/gateways/user-profile-gateway-impl.js";
import { SessionResolver } from "../interfaces/http/session-resolver.js";
import { createAuthControllers } from "./auth-module.js";
import { env } from "./env.js";
import { createExerciseControllers } from "./exercise-module.js";
import { createLocationControllers } from "./location-module.js";
import { createProgramControllers } from "./program-module.js";
import { createRoutineControllers } from "./routine-module.js";
import { createSessionControllers } from "./session-module.js";
import { createUserControllers } from "./user-module.js";
import { createPeopleControllers } from "./people-module.js";
import { createAdjustmentRequestControllers } from "./adjustment-request-module.js";
import { createEnrollmentRequestControllers } from "./enrollment-request-module.js";
import { createRoutineAssignmentRequestControllers } from "./routine-assignment-request-module.js";

// Aquí (y solo aquí) se eligen las piezas concretas y se conectan entre sí,
// de afuera hacia adentro.
export async function createContainer() {
    // Círculo 4: la base de datos.
    const prisma = createPrismaClient(env.DATABASE_URL);
    const mongoConnection = await connectMongo(env.MONGODB_URI);

    // Círculo 3: los gateways, con sus fuentes de datos.
    const userGateway = new UserGatewayImpl(new PrismaUserDataSource(prisma));
    const userProfileGateway = new UserProfileGatewayImpl(
        new PrismaUserProfileDataSource(prisma),
    );
    const locationGateway = new LocationGatewayImpl(
        new PrismaLocationDataSource(prisma),
    );
    const exerciseGateway = new ExerciseGatewayImpl(
        new PrismaExerciseDataSource(prisma),
    );
    const muscleGroupGateway = new MuscleGroupGatewayImpl(
        new PrismaMuscleGroupDataSource(prisma),
    );
    const routineGateway = new RoutineGatewayImpl(
        new PrismaRoutineDataSource(prisma),
    );
    const validatorRoutinesGateway = new ValidatorRoutinesGatewayImpl(
        new PrismaValidatorRoutinesDataSource(prisma),
    );
    const routineCompositionGateway = new RoutineCompositionGatewayImpl( 
        new PrismaRoutineCompositionDataSource(prisma),
    );
    const routineAssignmentGateway = new RoutineAssignmentGatewayImpl( 
        new PrismaRoutineAssignmentDataSource(prisma),
    );
    const routineAssignmentRequestGateway =
        new RoutineAssignmentRequestGatewayImpl(
            new PrismaRoutineAssignmentRequestDataSource(prisma),
        );
    const assignableClientGateway = new AssignableClientGatewayImpl( 
        new PrismaAssignableClientDataSource(prisma),
    );
    const trainingSessionGateway = new TrainingSessionGatewayImpl(
        new PrismaTrainingSessionDataSource(prisma),
    );
    const routineStructureGateway = new CachedRoutineStructureGateway(
        new RoutineStructureGatewayImpl(
            new MongoRoutineStructureDataSource(mongoConnection),
        ),
        env.ROUTINE_CACHE_TTL_SECONDS,
        env.ROUTINE_CACHE_MAX_ENTRIES,
    );
    const passwordHasher = new BcryptPasswordHashGateway(env.BCRYPT_ROUNDS);
    const tokenGateway = new JwtTokenGateway(
        env.JWT_SECRET,
        env.JWT_EXPIRES_IN_SECONDS,
    );
    const sessions = new SessionResolver(tokenGateway, userProfileGateway);

    // Reconciliación PostgreSQL ↔ MongoDB: vive fuera de los flujos de negocio
    // para actuar como red de seguridad ante borrados incompletos.
    const routineConsistencyService = new RoutineConsistencyService(
        routineGateway,
        routineStructureGateway,
    );
    const routineConsistency = {
        service: routineConsistencyService,
        job: new RoutineConsistencyJob(
            routineConsistencyService,
            env.ROUTINE_CONSISTENCY_INTERVAL_SECONDS,
        ),
    };

    // Círculo 3: los controladores, agrupados por funcionalidad.
    return {
        prisma,
        mongoConnection,
        routineConsistency,
        controllers: {
            ...createAuthControllers({
                userGateway,
                locationGateway,
                passwordHasher,
                tokenGateway,
                sessions,
            }),
            ...createUserControllers({
                userGateway,
                userProfileGateway,
                locationGateway,
                passwordHasher,
                sessions,
            }),
            ...createLocationControllers({ locationGateway, sessions }),
            ...createRoutineControllers({
                routines: routineGateway,
                routineStructures: routineStructureGateway,
                exercises: exerciseGateway,
                muscleGroups: muscleGroupGateway,
                routineAssignments: routineAssignmentGateway, 
                routineAssignmentRequests: routineAssignmentRequestGateway,
                assignableClients: assignableClientGateway, 
                routineCompositions: routineCompositionGateway, 
                validatorRoutines: validatorRoutinesGateway,
                sessions,
            }),
            ...createExerciseControllers({ prisma, sessions }),
            ...createProgramControllers({
                prisma,
                sessions,
                routines: routineGateway,
            }),
            ...createPeopleControllers({ prisma, sessions }),
            ...createSessionControllers({
                trainingSessions: trainingSessionGateway,
                routines: routineGateway,
                routineAssignments: routineAssignmentGateway,
                assignableClients: assignableClientGateway,
                sessions,
            }),
            ...createAdjustmentRequestControllers({
                prisma,
                routines: routineGateway,
                routineAssignments: routineAssignmentGateway,
                assignableClients: assignableClientGateway,
                sessions,
            }),
            ...createEnrollmentRequestControllers({ prisma, sessions }),
            ...createRoutineAssignmentRequestControllers({
                requests: routineAssignmentRequestGateway,
                sessions,
            }),
        },
    };
}
