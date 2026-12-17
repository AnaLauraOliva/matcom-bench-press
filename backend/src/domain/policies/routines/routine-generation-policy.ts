import {
    EXERCISE_INTENSITIES,
    EXERCISE_TYPES,
    type ExerciseTypeName,
} from "../../entities/exercises/exercise.js";
import type { Role } from "../../entities/users/role.js";
import {
    MAX_ROUTINE_EXERCISES,
    MIN_ROUTINE_EXERCISES,
    ROUTINE_NAME_MAX_LENGTH,
    type IGenerateRoutineInput,
    type IProgramGenerationTarget,
    type TypeProportions,
} from "../../entities/routines/routine-generation.js";

const GENERATOR_ROLES: ReadonlySet<Role> = new Set(["TRAINER", "HEAD_TRAINER"]);
const PROPORTION_TOLERANCE = 0.001;

/**
 * Reglas de autorización y validez para la generación automática de rutinas.
 */
export class RoutineGenerationPolicy {
    canGenerateRole(role: Role): boolean {
        return GENERATOR_ROLES.has(role);
    }

    hasPermissionForAllPrograms(
        programs: readonly IProgramGenerationTarget[],
    ): boolean {
        return programs.every((program) => program.hasGenerationPermission);
    }

    normalizeInput(input: IGenerateRoutineInput): IGenerateRoutineInput {
        return {
            name: input.name.trim().replace(/\s+/g, " "),
            programIds: [...new Set(input.programIds)],
            muscleGroupIds: [...new Set(input.muscleGroupIds)],
            exerciseCount: input.exerciseCount,
            typeProportions: this.normalizeProportions(input.typeProportions),
            intensity: input.intensity,
            preferredExerciseIds: [...new Set(input.preferredExerciseIds)],
        };
    }

    normalizeProportions(raw: TypeProportions): TypeProportions {
        const total = EXERCISE_TYPES.reduce(
            (sum, type) => sum + (raw[type] ?? 0),
            0,
        );
        if (total <= 0) {
            return { FUERZA: 0, CARDIO: 0, FLEXIBILIDAD: 0 };
        }
        return {
            FUERZA: raw.FUERZA / total,
            CARDIO: raw.CARDIO / total,
            FLEXIBILIDAD: raw.FLEXIBILIDAD / total,
        };
    }

    validateInput(input: IGenerateRoutineInput): string[] {
        const problems: string[] = [];
        if (input.name.length > ROUTINE_NAME_MAX_LENGTH) {
            problems.push(
                `El nombre no puede superar ${ROUTINE_NAME_MAX_LENGTH} caracteres.`,
            );
        }
        if (input.programIds.length === 0) {
            problems.push("Debe seleccionarse al menos un programa.");
        }
        if (
            !Number.isInteger(input.exerciseCount) ||
            input.exerciseCount < MIN_ROUTINE_EXERCISES ||
            input.exerciseCount > MAX_ROUTINE_EXERCISES
        ) {
            problems.push(
                `La cantidad de ejercicios debe estar entre ${MIN_ROUTINE_EXERCISES} y ${MAX_ROUTINE_EXERCISES}.`,
            );
        }
        if (!(EXERCISE_INTENSITIES as readonly string[]).includes(input.intensity)) {
            problems.push("La intensidad objetivo no es válida.");
        }
        if (input.preferredExerciseIds.length > input.exerciseCount) {
            problems.push(
                `La cantidad de ejercicios (${input.exerciseCount}) no puede ser menor que los ejercicios seleccionados (${input.preferredExerciseIds.length}).`,
            );
        }

        const values = EXERCISE_TYPES.map((type: ExerciseTypeName) => input.typeProportions[type]);
        if (values.some((v) => !Number.isFinite(v) || v < 0)) {
            problems.push("Las proporciones por tipo deben ser números no negativos.");
        } else {
            const sum = values.reduce((acc, v) => acc + v, 0);
            const matchesHundred = Math.abs(sum - 100) <= PROPORTION_TOLERANCE;
            const matchesUnit = Math.abs(sum - 1) <= PROPORTION_TOLERANCE;
            if (!matchesHundred && !matchesUnit) {
                problems.push("Las proporciones por tipo deben sumar 100 (o 1).");
            }
        }

        return problems;
    }
}
