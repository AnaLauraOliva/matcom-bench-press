import {
    EXERCISE_TYPES,
    type Exercise,
    type ExerciseIntensity,
    type ExerciseTypeName,
} from "../../entities/exercises/exercise.js";
import type { IntensityLevel } from "../../entities/routines/intensity-level.js";
import {
    ROUTINE_NAME_MAX_LENGTH,
    type IGenerateRoutineInput,
    type IGeneratedRoutinePlan,
    type IProgramGenerationTarget,
    type TypeProportions,
} from "../../entities/routines/routine-generation.js";
import type {
    IRoutineBlock,
    IRoutineBlockExercises,
    IRoutineStructureData,
} from "../../entities/routines/routine-structure.js";
import type { IGenerationParameters } from "../../entities/routines/routine-summary.js";

export type RoutineGenerationResult =
    | { readonly ok: true; readonly plan: IGeneratedRoutinePlan }
    | {
          readonly ok: false;
          readonly reason: "insufficient-exercises";
          readonly available: number;
          readonly requested: number;
      }
    | {
          readonly ok: false;
          readonly reason: "too-many-preferred-exercises";
          readonly preferred: number;
          readonly requested: number;
      };

interface SelectedSlot {
    readonly exercise: Exercise;
    readonly assignedType: ExerciseTypeName;
}

const INTENSITY_RANK: Readonly<Record<ExerciseIntensity, number>> = {
    BAJA: 0,
    MEDIA: 1,
    ALTA: 2,
};

const INTENSITY_LEVEL_MAP: Readonly<Record<ExerciseIntensity, IntensityLevel>> = {
    BAJA: "Bajo",
    MEDIA: "Medio",
    ALTA: "Alto",
};

const STRENGTH_PRESCRIPTION: Readonly<
    Record<ExerciseIntensity, { readonly sets: number; readonly repetitions: number }>
> = {
    BAJA: { sets: 3, repetitions: 12 },
    MEDIA: { sets: 3, repetitions: 10 },
    ALTA: { sets: 4, repetitions: 8 },
};

const CARDIO_SECONDS: Readonly<Record<ExerciseIntensity, number>> = {
    BAJA: 30,
    MEDIA: 45,
    ALTA: 60,
};

const CIRCUIT_ROUNDS: Readonly<Record<ExerciseIntensity, number>> = {
    BAJA: 2,
    MEDIA: 3,
    ALTA: 4,
};

/**
 * Servicio puro de dominio que selecciona ejercicios del banco y construye
 * la estructura de bloques de una rutina según los parámetros solicitados.
 */
export class RoutineGenerator {
    generate(params: {
        readonly input: IGenerateRoutineInput;
        readonly programs: readonly IProgramGenerationTarget[];
        readonly bankExercises: readonly Exercise[];
    }): RoutineGenerationResult {
        const { input, programs } = params;
        const uniqueBank = deduplicateExercises(params.bankExercises);
        const uniquePreferredCount = new Set(input.preferredExerciseIds).size;

        if (uniquePreferredCount > input.exerciseCount) {
            return {
                ok: false,
                reason: "too-many-preferred-exercises",
                preferred: uniquePreferredCount,
                requested: input.exerciseCount,
            };
        }

        if (uniqueBank.length < input.exerciseCount) {
            return {
                ok: false,
                reason: "insufficient-exercises",
                available: uniqueBank.length,
                requested: input.exerciseCount,
            };
        }

        const targetMuscles = resolveTargetMuscleGroups(input.muscleGroupIds, programs);
        const quotas = allocateTypeQuotas(input.exerciseCount, input.typeProportions);
        const selected = selectExercises({
            bank: uniqueBank,
            preferredIds: input.preferredExerciseIds,
            exerciseCount: input.exerciseCount,
            quotas,
            targetIntensity: input.intensity,
            targetMuscles,
        });

        const name = resolveRoutineName(input.name, programs);
        const parameters = computeActualParameters(selected);
        const structure = buildRoutineStructure(selected, input.intensity);

        return {
            ok: true,
            plan: {
                name,
                parameters,
                exerciseIds: selected.map((slot) => slot.exercise.id),
                structure,
            },
        };
    }
}

function deduplicateExercises(exercises: readonly Exercise[]): Exercise[] {
    const seen = new Set<number>();
    const result: Exercise[] = [];
    for (const exercise of exercises) {
        if (!seen.has(exercise.id)) {
            seen.add(exercise.id);
            result.push(exercise);
        }
    }
    return result;
}

function resolveTargetMuscleGroups(
    explicitIds: readonly number[],
    programs: readonly IProgramGenerationTarget[],
): ReadonlySet<number> {
    if (explicitIds.length > 0) {
        return new Set(explicitIds);
    }
    const union = new Set<number>();
    for (const program of programs) {
        for (const groupId of program.muscleGroupIds) {
            union.add(groupId);
        }
    }
    return union;
}

/**
 * Reparte `total` entre FUERZA, CARDIO y FLEXIBILIDAD usando el método
 * del resto mayor (Hamilton) para que la suma sea exactamente `total`.
 */
function allocateTypeQuotas(
    total: number,
    proportions: TypeProportions,
): Record<ExerciseTypeName, number> {
    const sum = EXERCISE_TYPES.reduce((acc, type) => acc + proportions[type], 0);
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

    let remaining = total - EXERCISE_TYPES.reduce((acc, t) => acc + quotas[t], 0);
    remainders.sort((a, b) => b.remainder - a.remainder);

    for (const item of remainders) {
        if (remaining <= 0) break;
        quotas[item.type] += 1;
        remaining -= 1;
    }

    return quotas;
}

function selectExercises(params: {
    readonly bank: readonly Exercise[];
    readonly preferredIds: readonly number[];
    readonly exerciseCount: number;
    readonly quotas: Readonly<Record<ExerciseTypeName, number>>;
    readonly targetIntensity: ExerciseIntensity;
    readonly targetMuscles: ReadonlySet<number>;
}): SelectedSlot[] {
    const { bank, preferredIds, exerciseCount, targetIntensity, targetMuscles } = params;
    const remainingQuota: Record<ExerciseTypeName, number> = { ...params.quotas };
    const preferredSet = new Set(preferredIds);

    // Todos los ejercicios marcados por el entrenador son obligatorios (<= exerciseCount);
    // los espacios restantes se completan automáticamente desde el banco.
    const mustIncludePool =
        preferredSet.size > 0
            ? bank.filter((exercise) => preferredSet.has(exercise.id))
            : [];
    const candidatePool = bank;

    const chosenIds = new Set<number>();
    const coveredMuscles = new Map<number, number>();
    const selected: SelectedSlot[] = [];

    const recordChoice = (exercise: Exercise, assignedType: ExerciseTypeName) => {
        chosenIds.add(exercise.id);
        if (remainingQuota[assignedType] > 0) {
            remainingQuota[assignedType] -= 1;
        }
        for (const groupId of exercise.muscleGroupIds) {
            coveredMuscles.set(groupId, (coveredMuscles.get(groupId) ?? 0) + 1);
        }
        selected.push({ exercise, assignedType });
    };

    // 1. Incluir todos los ejercicios obligatorios marcados por el entrenador.
    for (const exercise of mustIncludePool) {
        if (selected.length >= exerciseCount) break;
        const bestType = pickAssignedType(exercise, remainingQuota);
        recordChoice(exercise, bestType);
    }

    // 2. Cubrir las cuotas restantes por tipo buscando mejor encaje de músculo e intensidad.
    const typesByDemand = [...EXERCISE_TYPES].sort(
        (a, b) => remainingQuota[b] - remainingQuota[a],
    );
    for (const type of typesByDemand) {
        while (remainingQuota[type] > 0 && selected.length < exerciseCount) {
            const best = pickBestCandidate({
                pool: candidatePool,
                chosenIds,
                requiredType: type,
                targetIntensity,
                targetMuscles,
                coveredMuscles,
            });
            if (!best) break;
            recordChoice(best, type);
        }
    }

    // 3. Si algún tipo no tuvo suficientes candidatos en el banco, completar con el resto.
    while (selected.length < exerciseCount) {
        const best = pickBestCandidate({
            pool: candidatePool,
            chosenIds,
            requiredType: null,
            targetIntensity,
            targetMuscles,
            coveredMuscles,
        });
        if (!best) break;
        const assignedType = pickAssignedType(best, remainingQuota);
        recordChoice(best, assignedType);
    }

    return selected;
}

function pickAssignedType(
    exercise: Exercise,
    remainingQuota: Readonly<Record<ExerciseTypeName, number>>,
): ExerciseTypeName {
    const matchingOpen = exercise.types.find((type) => remainingQuota[type] > 0);
    if (matchingOpen) return matchingOpen;
    return exercise.types[0] ?? "FUERZA";
}

function pickBestCandidate(params: {
    readonly pool: readonly Exercise[];
    readonly chosenIds: ReadonlySet<number>;
    readonly requiredType: ExerciseTypeName | null;
    readonly targetIntensity: ExerciseIntensity;
    readonly targetMuscles: ReadonlySet<number>;
    readonly coveredMuscles: ReadonlyMap<number, number>;
}): Exercise | null {
    const {
        pool,
        chosenIds,
        requiredType,
        targetIntensity,
        targetMuscles,
        coveredMuscles,
    } = params;

    let bestExercise: Exercise | null = null;
    let bestScore = -Infinity;

    for (const candidate of pool) {
        if (chosenIds.has(candidate.id)) continue;
        if (requiredType !== null && !candidate.types.includes(requiredType)) {
            continue;
        }

        const score = scoreCandidate(
            candidate,
            targetIntensity,
            targetMuscles,
            coveredMuscles,
        );
        if (
            score > bestScore ||
            (score === bestScore &&
                bestExercise !== null &&
                candidate.id < bestExercise.id)
        ) {
            bestScore = score;
            bestExercise = candidate;
        }
    }

    return bestExercise;
}

function scoreCandidate(
    exercise: Exercise,
    targetIntensity: ExerciseIntensity,
    targetMuscles: ReadonlySet<number>,
    coveredMuscles: ReadonlyMap<number, number>,
): number {
    const intensityDistance = Math.abs(
        INTENSITY_RANK[exercise.intensity] - INTENSITY_RANK[targetIntensity],
    );
    const intensityScore = intensityDistance === 0 ? 30 : intensityDistance === 1 ? 15 : 0;

    let muscleScore = 0;
    for (const groupId of exercise.muscleGroupIds) {
        const isTarget = targetMuscles.size === 0 || targetMuscles.has(groupId);
        if (!isTarget) continue;
        const timesCovered = coveredMuscles.get(groupId) ?? 0;
        muscleScore += timesCovered === 0 ? 20 : 5;
    }

    // Preferir ejercicios específicos de un solo tipo antes que los polivalentes
    // para conservar los multi-tipo como comodines si escasea otro tipo.
    const specificityScore = exercise.types.length === 1 ? 3 : 0;

    return intensityScore + muscleScore + specificityScore;
}

function resolveRoutineName(
    requestedName: string,
    programs: readonly IProgramGenerationTarget[],
): string {
    if (requestedName.length > 0) {
        return requestedName.slice(0, ROUTINE_NAME_MAX_LENGTH);
    }
    const programLabel = programs.map((program) => program.name).join(", ");
    const base = programLabel ? `Rutina · ${programLabel}` : "Rutina generada";
    return base.slice(0, ROUTINE_NAME_MAX_LENGTH);
}

function computeActualParameters(selected: readonly SelectedSlot[]): IGenerationParameters {
    const total = selected.length;
    if (total === 0) {
        return { exercisesNumber: 0, strength: 0, cardio: 0, flexibility: 0 };
    }

    const counts: Record<ExerciseTypeName, number> = {
        FUERZA: 0,
        CARDIO: 0,
        FLEXIBILIDAD: 0,
    };
    for (const slot of selected) {
        counts[slot.assignedType] += 1;
    }

    // Reparto en centésimas para garantizar strength + cardio + flexibility === 1.00 exacto.
    const basisPoints = allocateTypeQuotas(100, counts);

    return {
        exercisesNumber: total,
        strength: basisPoints.FUERZA / 100,
        cardio: basisPoints.CARDIO / 100,
        flexibility: basisPoints.FLEXIBILIDAD / 100,
    };
}

function buildRoutineStructure(
    selected: readonly SelectedSlot[],
    targetIntensity: ExerciseIntensity,
): IRoutineStructureData {
    const blocks: IRoutineBlock[] = [];
    const { warmup, main } = splitWarmupAndMain(selected);

    if (warmup.length > 0) {
        blocks.push({
            type: "Calentamiento",
            order: blocks.length + 1,
            duration: warmup.length * 5,
            repetitions: null,
            rest: null,
            exercises: warmup.map((slot, idx) =>
                toWarmupExercise(slot, idx + 1),
            ),
            blocks: [],
        });
    }

    const strengthSlots = main.filter((s) => s.assignedType === "FUERZA");
    const cardioSlots = main.filter((s) => s.assignedType === "CARDIO");
    const flexibilitySlots = main.filter(
        (s) => s.assignedType === "FLEXIBILIDAD",
    );

    if (strengthSlots.length > 0) {
        blocks.push({
            type: "Serie",
            order: blocks.length + 1,
            duration: null,
            repetitions: null,
            rest: targetIntensity === "BAJA" ? 1 : 2,
            exercises: strengthSlots.map((slot, idx) =>
                toStrengthExercise(slot.exercise, idx + 1),
            ),
            blocks: [],
        });
    }

    if (cardioSlots.length > 0) {
        blocks.push({
            type: "Circuito",
            order: blocks.length + 1,
            duration: null,
            repetitions: CIRCUIT_ROUNDS[targetIntensity],
            rest: 1,
            exercises: cardioSlots.map((slot, idx) =>
                toCardioExercise(slot.exercise, idx + 1),
            ),
            blocks: [],
        });
    }

    if (flexibilitySlots.length > 0) {
        blocks.push({
            type: "Serie",
            order: blocks.length + 1,
            duration: null,
            repetitions: null,
            rest: 1,
            exercises: flexibilitySlots.map((slot, idx) =>
                toFlexibilityExercise(slot.exercise, idx + 1),
            ),
            blocks: [],
        });
    }

    if (blocks.length >= 2) {
        blocks.push({
            type: "Descanso",
            order: blocks.length + 1,
            duration: 3,
            repetitions: null,
            rest: null,
            exercises: [],
            blocks: [],
        });
    }

    return {
        version: 1,
        blocks,
    };
}

function splitWarmupAndMain(selected: readonly SelectedSlot[]): {
    readonly warmup: readonly SelectedSlot[];
    readonly main: readonly SelectedSlot[];
} {
    if (selected.length <= 1) {
        return { warmup: [], main: selected };
    }

    const warmupCount = selected.length >= 5 ? 2 : 1;
    const rankedForWarmup = [...selected].sort((a, b) => {
        const priority = (slot: SelectedSlot) => {
            if (slot.assignedType === "FLEXIBILIDAD") return 0;
            if (slot.assignedType === "CARDIO") return 1;
            if (slot.exercise.intensity === "BAJA") return 2;
            return 3;
        };
        return priority(a) - priority(b);
    });

    const warmupSet = new Set(
        rankedForWarmup.slice(0, warmupCount).map((s) => s.exercise.id),
    );
    const warmup = selected.filter((s) => warmupSet.has(s.exercise.id));
    const main = selected.filter((s) => !warmupSet.has(s.exercise.id));
    return { warmup, main };
}

function toWarmupExercise(
    slot: SelectedSlot,
    order: number,
): IRoutineBlockExercises {
    const { exercise, assignedType } = slot;
    if (assignedType === "FUERZA") {
        return {
            exerciseId: exercise.id,
            exerciseName: exercise.name,
            order,
            sets: 2,
            repetitions: 10,
            time: null,
            intensity: INTENSITY_LEVEL_MAP[exercise.intensity],
        };
    }
    return {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        order,
        sets: assignedType === "FLEXIBILIDAD" ? 2 : null,
        repetitions: null,
        time: assignedType === "CARDIO" ? 60 : 30,
        intensity: INTENSITY_LEVEL_MAP[exercise.intensity],
    };
}

function toStrengthExercise(
    exercise: Exercise,
    order: number,
): IRoutineBlockExercises {
    const prescription = STRENGTH_PRESCRIPTION[exercise.intensity];
    return {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        order,
        sets: prescription.sets,
        repetitions: prescription.repetitions,
        time: null,
        intensity: INTENSITY_LEVEL_MAP[exercise.intensity],
    };
}

function toCardioExercise(
    exercise: Exercise,
    order: number,
): IRoutineBlockExercises {
    return {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        order,
        sets: null,
        repetitions: null,
        time: CARDIO_SECONDS[exercise.intensity],
        intensity: INTENSITY_LEVEL_MAP[exercise.intensity],
    };
}

function toFlexibilityExercise(
    exercise: Exercise,
    order: number,
): IRoutineBlockExercises {
    return {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        order,
        sets: 3,
        repetitions: null,
        time: exercise.intensity === "ALTA" ? 45 : 30,
        intensity: INTENSITY_LEVEL_MAP[exercise.intensity],
    };
}
