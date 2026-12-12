import type { Exercise } from "../../domain/entities/exercise.js";
import type {
    IManualRoutineInput,
    IProgramGenerationTarget,
} from "../../domain/entities/routine-generation.js";
import type { ManualRoutinePolicy } from "../../domain/policies/manual-routine-policy.js";
import { ExerciseNotFoundError } from "../errors/exercise-errors.js";
import {
    ProgramNotFoundError,
    RoutineGenerationForbiddenError,
} from "../errors/application-errors.js";
import type { ApplicationError } from "../errors/application-errors.js";
import { InactiveProgramError } from "../errors/program-errors.js";
import type { ExerciseGateway } from "../gateways/exercise-gateway.js";
import type { IRoutineGateway } from "../gateways/routine-gateway.js";

export interface IManualRoutineSelectionDependencies {
    readonly routines: IRoutineGateway;
    readonly exercises: ExerciseGateway;
    readonly policy: ManualRoutinePolicy;
}

export type ManualRoutineSelectionResult =
    | {
          readonly ok: true;
          readonly programs: readonly IProgramGenerationTarget[];
          readonly selectedExercises: readonly Exercise[];
          readonly exercisesById: ReadonlyMap<number, Exercise>;
      }
    | { readonly ok: false; readonly failure: ApplicationError };

/**
 * Comprueba que el entrenador puede generar en los programas indicados y que
 * todos los ejercicios elegidos existen. Lo comparten la creación y la
 * modificación manual para que apliquen exactamente las mismas reglas.
 */
export async function loadManualRoutineSelection(
    actorId: number,
    input: IManualRoutineInput,
    dependencies: IManualRoutineSelectionDependencies,
): Promise<ManualRoutineSelectionResult> {
    const { routines, exercises, policy } = dependencies;

    const programs = await routines.findProgramsForGeneration(
        actorId,
        input.programIds,
    );
    const foundProgramIds = new Set(programs.map((program) => program.id));
    const missingProgramId = input.programIds.find(
        (id) => !foundProgramIds.has(id),
    );
    if (missingProgramId !== undefined) {
        return {
            ok: false,
            failure: new ProgramNotFoundError(missingProgramId),
        };
    }

    const inactiveProgram = programs.find((program) => !program.active);
    if (inactiveProgram) {
        return {
            ok: false,
            failure: new InactiveProgramError(inactiveProgram.id),
        };
    }

    if (!policy.hasPermissionForAllPrograms(programs)) {
        return {
            ok: false,
            failure: new RoutineGenerationForbiddenError(),
        };
    }

    const foundExercises = await exercises.findByIds(input.exerciseIds);
    const foundExerciseIds = new Set(
        foundExercises.map((exercise) => exercise.id),
    );
    const missingExerciseId = input.exerciseIds.find(
        (id) => !foundExerciseIds.has(id),
    );
    if (missingExerciseId !== undefined) {
        return {
            ok: false,
            failure: new ExerciseNotFoundError(missingExerciseId),
        };
    }

    // Se conserva el orden elegido por el entrenador para que el cálculo de
    // parámetros sea determinista.
    const exercisesById = new Map(
        foundExercises.map((exercise) => [exercise.id, exercise]),
    );
    const selectedExercises = input.exerciseIds.map((id) => {
        const exercise = exercisesById.get(id);
        if (exercise === undefined) {
            throw new Error(
                `El ejercicio ${id} desapareció durante la generación de la rutina.`,
            );
        }
        return exercise;
    });

    return {
        ok: true,
        programs,
        selectedExercises,
        exercisesById,
    };
}
