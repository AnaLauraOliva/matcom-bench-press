import {
    EXERCISE_TYPES,
    type Exercise,
    type ExerciseTypeName,
} from "../entities/exercise.js";
import type { Role } from "../entities/role.js";
import {
    MAX_ROUTINE_EXERCISES,
    MIN_MANUAL_MUSCLE_COVERAGE,
    MIN_ROUTINE_EXERCISES,
    ROUTINE_NAME_MAX_LENGTH,
    type IManualRoutineInput,
    type IProgramGenerationTarget,
} from "../entities/routine-generation.js";
import type { IGenerationParameters } from "../entities/routine-summary.js";
import { RoutineGenerationPolicy } from "./routine-generation-policy.js";

export interface IProgramMuscleCoverage {
    readonly programId: number;
    readonly programName: string;
    readonly covered: number;
    readonly total: number;
    readonly required: number;
    readonly satisfied: boolean;
}

/**
 * Reglas de la creación manual de rutinas: quién puede crearlas, qué datos son
 * obligatorios, cómo se calculan los parámetros de generación a partir de los
 * ejercicios elegidos y cuánto debe cubrir la selección de cada programa.
 */
export class ManualRoutinePolicy {
    private readonly generationPolicy = new RoutineGenerationPolicy();

    canGenerateRole(role: Role): boolean {
        return this.generationPolicy.canGenerateRole(role);
    }

    hasPermissionForAllPrograms(
        programs: readonly IProgramGenerationTarget[],
    ): boolean {
        return this.generationPolicy.hasPermissionForAllPrograms(programs);
    }

    normalizeInput(input: IManualRoutineInput): IManualRoutineInput {
        return {
            name: input.name.trim().replace(/\s+/g, " "),
            programIds: [...new Set(input.programIds)],
            exerciseIds: [...new Set(input.exerciseIds)],
            structure: input.structure,
            force: input.force,
        };
    }

    validateInput(input: IManualRoutineInput): string[] {
        const problems: string[] = [];

        if (input.name.length === 0) {
            problems.push("El nombre de la rutina es obligatorio.");
        }
        if (input.name.length > ROUTINE_NAME_MAX_LENGTH) {
            problems.push(
                `El nombre no puede superar ${ROUTINE_NAME_MAX_LENGTH} caracteres.`,
            );
        }
        if (input.programIds.length === 0) {
            problems.push("Debe seleccionarse al menos un programa.");
        }
        if (
            input.exerciseIds.length < MIN_ROUTINE_EXERCISES ||
            input.exerciseIds.length > MAX_ROUTINE_EXERCISES
        ) {
            problems.push(
                `La cantidad de ejercicios debe estar entre ${MIN_ROUTINE_EXERCISES} y ${MAX_ROUTINE_EXERCISES}.`,
            );
        }
        if (input.structure.blocks.length === 0) {
            problems.push("La estructura debe contener al menos un bloque.");
        }

        const structureIds = new Set<number>();
        collectStructureExerciseIds(input.structure.blocks, structureIds);

        const selectedIds = new Set(input.exerciseIds);
        const notSelected = [...structureIds].filter(
            (id) => !selectedIds.has(id),
        );
        if (notSelected.length > 0) {
            problems.push(
                `La estructura incluye ejercicios no seleccionados: ${notSelected.join(", ")}.`,
            );
        }

        const unused = input.exerciseIds.filter((id) => !structureIds.has(id));
        if (unused.length > 0) {
            problems.push(
                `Los ejercicios seleccionados no aparecen en la estructura: ${unused.join(", ")}.`,
            );
        }

        return problems;
    }

    /**
     * Calcula la cobertura de cada programa por separado: una rutina que
     * pertenece a varios programas debe cubrir al menos el 70% de los grupos de
     * cada uno de ellos (salvo force=true, que decide el caso de uso).
     */
    checkCoverage(
        programs: readonly IProgramGenerationTarget[],
        exercises: readonly Exercise[],
    ): readonly IProgramMuscleCoverage[] {
        const coveredGroups = new Set<number>();
        for (const exercise of exercises) {
            for (const groupId of exercise.muscleGroupIds) {
                coveredGroups.add(groupId);
            }
        }

        return programs.map((program) => {
            const total = program.muscleGroupIds.length;
            const covered = program.muscleGroupIds.filter((groupId) =>
                coveredGroups.has(groupId),
            ).length;
            const required =
                total === 0
                    ? 0
                    : Math.ceil(total * MIN_MANUAL_MUSCLE_COVERAGE - 1e-9);

            return {
                programId: program.id,
                programName: program.name,
                covered,
                total,
                required,
                satisfied: total === 0 || covered >= required,
            };
        });
    }

    /**
     * Calcula los parámetros que se persisten en `Rutina`. Cada ejercicio
     * aporta un único tipo (el primero según la prioridad del dominio) para que
     * fuerza + cardio + flexibilidad sumen exactamente 1.
     */
    computeParameters(exercises: readonly Exercise[]): IGenerationParameters {
        const counts: Record<ExerciseTypeName, number> = {
            FUERZA: 0,
            CARDIO: 0,
            FLEXIBILIDAD: 0,
        };
        for (const exercise of exercises) {
            counts[primaryType(exercise)] += 1;
        }

        const basisPoints = allocateTypeQuotas(100, counts);
        return {
            exercisesNumber: exercises.length,
            strength: basisPoints.FUERZA / 100,
            cardio: basisPoints.CARDIO / 100,
            flexibility: basisPoints.FLEXIBILIDAD / 100,
        };
    }
}

function primaryType(exercise: Exercise): ExerciseTypeName {
    return EXERCISE_TYPES.find((type) => exercise.types.includes(type)) ?? "FUERZA";
}

// Tipo auxiliar para la recursión sin acoplar la política a los detalles del
// esquema de entrada.
interface IManualRoutineBlockLike {
    readonly exercises: readonly { readonly exerciseId: number }[];
    readonly blocks: readonly IManualRoutineBlockLike[];
}

function collectStructureExerciseIds(
    blocks: readonly IManualRoutineBlockLike[],
    target: Set<number>,
): void {
    for (const block of blocks) {
        for (const exercise of block.exercises) {
            target.add(exercise.exerciseId);
        }
        collectStructureExerciseIds(block.blocks, target);
    }
}

/**
 * Reparte `total` entre FUERZA, CARDIO y FLEXIBILIDAD con el método del resto
 * mayor (Hamilton), igual que el generador automático, para que la suma sea
 * exactamente `total`.
 */
function allocateTypeQuotas(
    total: number,
    proportions: Readonly<Record<ExerciseTypeName, number>>,
): Record<ExerciseTypeName, number> {
    const sum = EXERCISE_TYPES.reduce(
        (acc, type) => acc + proportions[type],
        0,
    );
    const quotas: Record<ExerciseTypeName, number> = {
        FUERZA: 0,
        CARDIO: 0,
        FLEXIBILIDAD: 0,
    };
    if (sum <= 0) {
        quotas.FUERZA = total;
        return quotas;
    }

    const remainders = EXERCISE_TYPES.map((type) => {
        const exact = (proportions[type] / sum) * total;
        const base = Math.floor(exact);
        quotas[type] = base;
        return { type, remainder: exact - base };
    });

    let remaining =
        total - EXERCISE_TYPES.reduce((acc, type) => acc + quotas[type], 0);
    remainders.sort((a, b) => b.remainder - a.remainder);

    for (const item of remainders) {
        if (remaining <= 0) break;
        quotas[item.type] += 1;
        remaining -= 1;
    }

    return quotas;
}
