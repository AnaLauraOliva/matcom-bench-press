import { ExerciseAccessPolicy } from "../../domain/policies/exercises/exercise-access-policy.js";
import { ExerciseDataPolicy } from "../../domain/policies/exercises/exercise-data-policy.js";
import { MuscleGroupChecker } from "../../application/services/exercises/muscle-group-checker.js";
import { CreateExerciseInteractor } from "../../application/use-cases/exercises/create-exercise/create-exercise-interactor.js";
import { DeleteExerciseInteractor } from "../../application/use-cases/exercises/delete-exercise/delete-exercise-interactor.js";
import { ListExercisesInteractor } from "../../application/use-cases/exercises/list-exercises/list-exercises-interactor.js";
import { ListMuscleGroupsInteractor } from "../../application/use-cases/exercises/list-muscle-groups/list-muscle-groups-interactor.js";
import { UpdateExerciseInteractor } from "../../application/use-cases/exercises/update-exercise/update-exercise-interactor.js";
import type { PrismaClient } from "../../infrastructure/database/prisma/prisma-client.js";
import { PrismaExerciseDataSource } from "../../infrastructure/database/prisma/exercises/prisma-exercise-data-source.js";
import { PrismaMuscleGroupDataSource } from "../../infrastructure/database/prisma/exercises/prisma-muscle-group-data-source.js";
import { CreateExerciseController } from "../../interfaces/controllers/exercises/create-exercise-controller.js";
import { DeleteExerciseController } from "../../interfaces/controllers/exercises/delete-exercise-controller.js";
import { ListExercisesController } from "../../interfaces/controllers/exercises/list-exercises-controller.js";
import { ListMuscleGroupsController } from "../../interfaces/controllers/exercises/list-muscle-groups-controller.js";
import { UpdateExerciseController } from "../../interfaces/controllers/exercises/update-exercise-controller.js";
import { ExerciseGatewayImpl } from "../../interfaces/gateways/exercises/exercise-gateway-impl.js";
import { MuscleGroupGatewayImpl } from "../../interfaces/gateways/exercises/muscle-group-gateway-impl.js";
import type { SessionResolver } from "../../interfaces/http/session-resolver.js";

export interface ExerciseModuleDependencies {
    readonly prisma: PrismaClient;
    readonly sessions: SessionResolver;
}

// Cableado de la funcionalidad de ejercicios (igual que haría container.ts, pero aparte
// para no inflarlo). container.ts solo tiene que esparcir lo que devuelve esta función.
export function createExerciseControllers({ prisma, sessions }: ExerciseModuleDependencies) {
    // Círculo 1: las reglas de negocio.
    const accessPolicy = new ExerciseAccessPolicy();
    const dataPolicy = new ExerciseDataPolicy();

    // Círculo 3: los gateways, con sus fuentes de datos (Prisma).
    const exercises = new ExerciseGatewayImpl(new PrismaExerciseDataSource(prisma));
    const muscleGroups = new MuscleGroupGatewayImpl(new PrismaMuscleGroupDataSource(prisma));

    // Círculo 2: el servicio compartido y los casos de uso.
    const groupChecker = new MuscleGroupChecker(muscleGroups);
    const createExercise = new CreateExerciseInteractor(exercises, groupChecker, accessPolicy, dataPolicy);
    const updateExercise = new UpdateExerciseInteractor(exercises, groupChecker, accessPolicy, dataPolicy);
    const deleteExercise = new DeleteExerciseInteractor(exercises, accessPolicy);
    const listExercises = new ListExercisesInteractor(exercises, accessPolicy);
    const listMuscleGroups = new ListMuscleGroupsInteractor(muscleGroups, accessPolicy);

    // Círculo 3: los controladores.
    return {
        createExercise: new CreateExerciseController(sessions, createExercise),
        updateExercise: new UpdateExerciseController(sessions, updateExercise),
        deleteExercise: new DeleteExerciseController(sessions, deleteExercise),
        listExercises: new ListExercisesController(sessions, listExercises),
        listMuscleGroups: new ListMuscleGroupsController(sessions, listMuscleGroups),
    };
}
