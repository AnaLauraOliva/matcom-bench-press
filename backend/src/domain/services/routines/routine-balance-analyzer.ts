import {
    EXERCISE_INTENSITIES,
    EXERCISE_TYPES,
    type Exercise,
    type ExerciseIntensity,
    type ExerciseTypeName,
} from "../../entities/exercises/exercise.js";
import type { IntensityLevel } from "../../entities/routines/intensity-level.js";
import {
    MAX_ROUTINE_EXERCISES,
    MIN_ROUTINE_EXERCISES,
} from "../../entities/routines/routine-generation.js";
import {
    BALANCE_THRESHOLDS,
    type IBalanceCriterionResult,
    type IComposedProgram,
    type IIntensityShare,
    type IMuscleGroupShare,
    type IRoutineBalanceAnalysis,
    type IRoutineComparison,
    type IRoutinePercentage,
    type ITypeProportion,
} from "../../entities/routines/routine-comparison.js";
import type { IGenerationParameters } from "../../entities/routines/routine-summary.js";

const INTENSITY_LEVEL_MAP: Readonly<Record<ExerciseIntensity, IntensityLevel>> = {
    BAJA: "Bajo",
    MEDIA: "Medio",
    ALTA: "Alto",
};

export interface IBalanceAnalysisInput {
    // Lo que la rutina declara (proporciones por tipo y cantidad de ejercicios).
    readonly parameters: IGenerationParameters;
    readonly programs: readonly IComposedProgram[];
    // Ejercicios de la rutina ya resueltos desde el banco.
    readonly exercises: readonly Exercise[];
    // Ids de la rutina que ya no existen en el banco.
    readonly missingExerciseCount: number;
    readonly muscleGroupNames: ReadonlyMap<number, string>;
}

/**
 * Servicio puro de dominio: calcula la distribución de ejercicios por grupo muscular
 * y por intensidad de una rutina, y evalúa sus criterios de equilibrio.
 * No consulta nada: recibe los datos ya leídos.
 */
export class RoutineBalanceAnalyzer {
    analyze(input: IBalanceAnalysisInput): IRoutineBalanceAnalysis {
        const { parameters, programs, exercises } = input;
        const total = exercises.length;

        // ---- Distribución por grupo muscular ----
        const groupCounts = new Map<number, number>();
        for (const exercise of exercises) {
            for (const groupId of new Set(exercise.muscleGroupIds)) {
                groupCounts.set(groupId, (groupCounts.get(groupId) ?? 0) + 1);
            }
        }
        const totalAssignments = sum([...groupCounts.values()]);
        const targetGroups = new Set(
            programs.flatMap((program) => program.muscleGroupIds),
        );
        const nameOf = (id: number) =>
            input.muscleGroupNames.get(id) ?? `Grupo ${id}`;

        const muscleGroupDistribution: IMuscleGroupShare[] = [
            ...new Set([...targetGroups, ...groupCounts.keys()]),
        ]
            .map((id) => ({
                muscleGroupId: id,
                name: nameOf(id),
                exercises: groupCounts.get(id) ?? 0,
                percentage: percent(groupCounts.get(id) ?? 0, totalAssignments),
            }))
            .sort(
                (a, b) =>
                    b.exercises - a.exercises || a.name.localeCompare(b.name),
            );

        // ---- Distribución por intensidad ----
        const intensityDistribution: IIntensityShare[] = EXERCISE_INTENSITIES.map(
            (intensity) => {
                const count = exercises.filter(
                    (exercise) => exercise.intensity === intensity,
                ).length;
                return {
                    intensity: INTENSITY_LEVEL_MAP[intensity],
                    exercises: count,
                    percentage: percent(count, total),
                };
            },
        );

        // ---- Tipos: lo declarado frente a lo que hay en la rutina ----
        const declared: Record<ExerciseTypeName, number> = {
            FUERZA: parameters.strength,
            CARDIO: parameters.cardio,
            FLEXIBILIDAD: parameters.flexibility,
        };
        const declaredSum = sum(EXERCISE_TYPES.map((type) => declared[type]));
        const exercisesOfType = (type: ExerciseTypeName) =>
            exercises.filter((exercise) => exercise.types.includes(type)).length;
        const typeProportions: ITypeProportion[] = EXERCISE_TYPES.map((type) => ({
            type,
            declaredPercentage:
                declaredSum > 0 ? percent(declared[type], declaredSum) : 0,
            exercisesOfType: exercisesOfType(type),
        }));

        // ---- Criterios de equilibrio ----
        const criteria: IBalanceCriterionResult[] = [
            this.checkExerciseCount(input),
            this.checkTypeProportions(exercises, declared, declaredSum),
            this.checkMuscleCoverage(targetGroups, groupCounts, total, nameOf),
            this.checkMuscleBalance(
                targetGroups,
                groupCounts,
                totalAssignments,
                nameOf,
            ),
            this.checkIntensityBalance(exercises),
        ];
        const evaluated = criteria.filter((c) => c.status !== "NOT_EVALUABLE");
        const met = evaluated.filter((c) => c.status === "MET").length;

        return {
            exerciseCount: total,
            muscleGroupDistribution,
            intensityDistribution,
            typeProportions,
            criteria,
            criteriaMet: met,
            criteriaEvaluated: evaluated.length,
            balanced: evaluated.length > 0 && met === evaluated.length,
        };
    }

    // Matrices para comparar varias rutinas lado a lado.
    compare(
        items: readonly {
            readonly routineId: number;
            readonly analysis: IRoutineBalanceAnalysis;
        }[],
    ): IRoutineComparison {
        const groupNames = new Map<number, string>();
        for (const { analysis } of items) {
            for (const share of analysis.muscleGroupDistribution) {
                groupNames.set(share.muscleGroupId, share.name);
            }
        }
        const muscleGroups = [...groupNames.entries()]
            .map(([muscleGroupId, name]) => ({
                muscleGroupId,
                name,
                percentages: items.map(
                    ({ routineId, analysis }): IRoutinePercentage => ({
                        routineId,
                        percentage:
                            analysis.muscleGroupDistribution.find(
                                (share) => share.muscleGroupId === muscleGroupId,
                            )?.percentage ?? 0,
                    }),
                ),
            }))
            .sort((a, b) => a.name.localeCompare(b.name));

        const intensities = EXERCISE_INTENSITIES.map((key) => {
            const intensity = INTENSITY_LEVEL_MAP[key];
            return {
                intensity,
                percentages: items.map(
                    ({ routineId, analysis }): IRoutinePercentage => ({
                        routineId,
                        percentage:
                            analysis.intensityDistribution.find(
                                (share) => share.intensity === intensity,
                            )?.percentage ?? 0,
                    }),
                ),
            };
        });

        // Matriz criterio x rutina (todas las rutinas evalúan los mismos criterios).
        const criteria = (items[0]?.analysis.criteria ?? []).map(
            ({ code, name }) => ({
                code,
                name,
                results: items.map(({ routineId, analysis }) => ({
                    routineId,
                    status:
                        analysis.criteria.find((c) => c.code === code)
                            ?.status ?? ("NOT_EVALUABLE" as const),
                })),
            }),
        );

        const balanceRanking = items
            .map(({ routineId, analysis }) => ({
                routineId,
                criteriaMet: analysis.criteriaMet,
                criteriaEvaluated: analysis.criteriaEvaluated,
                balanced: analysis.balanced,
            }))
            .sort(
                (a, b) =>
                    b.criteriaMet - a.criteriaMet ||
                    ratio(b.criteriaMet, b.criteriaEvaluated) -
                        ratio(a.criteriaMet, a.criteriaEvaluated),
            ); // sort es estable: en empate se respeta el orden pedido

        return { muscleGroups, intensities, criteria, balanceRanking };
    }

    // 1. Lo declarado (exercisesNumber) coincide con lo que la rutina contiene.
    private checkExerciseCount(
        input: IBalanceAnalysisInput,
    ): IBalanceCriterionResult {
        const actual = input.exercises.length;
        const declared = input.parameters.exercisesNumber;
        const name = "Cantidad de ejercicios coherente";
        const problems: string[] = [];
        if (actual !== declared) {
            problems.push(
                `declara ${declared} ejercicios pero contiene ${actual}`,
            );
        }
        if (input.missingExerciseCount > 0) {
            problems.push(
                `${input.missingExerciseCount} ejercicio(s) ya no existen en el banco`,
            );
        }
        if (actual < MIN_ROUTINE_EXERCISES || actual > MAX_ROUTINE_EXERCISES) {
            problems.push(
                `debe tener entre ${MIN_ROUTINE_EXERCISES} y ${MAX_ROUTINE_EXERCISES} ejercicios`,
            );
        }
        return problems.length === 0
            ? criterion("EXERCISE_COUNT", name, "MET", `Contiene ${actual} ejercicios, igual que lo declarado.`)
            : criterion("EXERCISE_COUNT", name, "NOT_MET", `La rutina ${problems.join("; ")}.`);
    }

    // 2. Las proporciones por tipo suman 100 % y los ejercicios de la rutina pueden sostenerlas.
    private checkTypeProportions(
        exercises: readonly Exercise[],
        declared: Readonly<Record<ExerciseTypeName, number>>,
        declaredSum: number,
    ): IBalanceCriterionResult {
        const name = "Proporción por tipo de ejercicio";
        if (exercises.length === 0) {
            return notEvaluable("TYPE_PROPORTIONS", name, "La rutina no tiene ejercicios.");
        }
        const tol = BALANCE_THRESHOLDS.proportionSumTolerance;
        const sumsToOne = Math.abs(declaredSum - 1) <= tol;
        const sumsToHundred = Math.abs(declaredSum - 100) <= tol * 100;
        if (!sumsToOne && !sumsToHundred) {
            return criterion(
                "TYPE_PROPORTIONS",
                name,
                "NOT_MET",
                "Las proporciones de fuerza, cardio y flexibilidad no suman 100 %.",
            );
        }

        // Mínimo de ejercicios de cada tipo que la proporción exige (redondeo hacia abajo).
        const n = exercises.length;
        const demand: Record<ExerciseTypeName, number> = {
            FUERZA: Math.floor((declared.FUERZA / declaredSum) * n + 1e-9),
            CARDIO: Math.floor((declared.CARDIO / declaredSum) * n + 1e-9),
            FLEXIBILIDAD: Math.floor((declared.FLEXIBILIDAD / declaredSum) * n + 1e-9),
        };
        if (canSustainDemand(exercises, demand)) {
            return criterion(
                "TYPE_PROPORTIONS",
                name,
                "MET",
                "Los ejercicios incluidos permiten sostener las proporciones de fuerza, cardio y flexibilidad declaradas.",
            );
        }
        const short = EXERCISE_TYPES.filter(
            (type) =>
                exercises.filter((e) => e.types.includes(type)).length <
                demand[type],
        );
        const detail =
            short.length > 0
                ? `faltan ejercicios de ${short.join(", ")}`
                : "los ejercicios multi-tipo no alcanzan para repartirse entre los tipos declarados";
        return criterion(
            "TYPE_PROPORTIONS",
            name,
            "NOT_MET",
            `Las proporciones declaradas no se pueden sostener: ${detail}.`,
        );
    }

    // 3. Los ejercicios cubren todos los grupos musculares de los programas de la rutina.
    private checkMuscleCoverage(
        targetGroups: ReadonlySet<number>,
        groupCounts: ReadonlyMap<number, number>,
        total: number,
        nameOf: (id: number) => string,
    ): IBalanceCriterionResult {
        const name = "Cobertura de grupos musculares del programa";
        if (total === 0) {
            return notEvaluable("MUSCLE_COVERAGE", name, "La rutina no tiene ejercicios.");
        }
        if (targetGroups.size === 0) {
            return notEvaluable(
                "MUSCLE_COVERAGE",
                name,
                "Los programas de la rutina no tienen grupos musculares definidos.",
            );
        }
        const missing = [...targetGroups].filter(
            (id) => (groupCounts.get(id) ?? 0) === 0,
        );
        const covered = targetGroups.size - missing.length;
        return missing.length === 0
            ? criterion("MUSCLE_COVERAGE", name, "MET", `Cubre los ${targetGroups.size} grupos musculares de sus programas.`)
            : criterion(
                  "MUSCLE_COVERAGE",
                  name,
                  "NOT_MET",
                  `Cubre ${covered} de ${targetGroups.size} grupos de sus programas. Faltan: ${missing.map(nameOf).join(", ")}.`,
              );
    }

    // 4. Ningún grupo muscular domina la rutina.
    private checkMuscleBalance(
        targetGroups: ReadonlySet<number>,
        groupCounts: ReadonlyMap<number, number>,
        totalAssignments: number,
        nameOf: (id: number) => string,
    ): IBalanceCriterionResult {
        const name = "Reparto equilibrado entre grupos musculares";
        if (totalAssignments === 0) {
            return notEvaluable(
                "MUSCLE_BALANCE",
                name,
                "Los ejercicios de la rutina no tienen grupos musculares asignados.",
            );
        }
        const relevantGroups = Math.max(targetGroups.size, groupCounts.size);
        const allowed = Math.max(
            BALANCE_THRESHOLDS.maxMuscleGroupShare,
            1 / relevantGroups,
        );
        let topId = -1;
        let topCount = 0;
        for (const [id, count] of groupCounts) {
            if (count > topCount) {
                topId = id;
                topCount = count;
            }
        }
        const share = topCount / totalAssignments;
        return share <= allowed + 1e-9
            ? criterion("MUSCLE_BALANCE", name, "MET", `El grupo con más peso (${nameOf(topId)}) concentra ${percent(topCount, totalAssignments)} %, dentro del máximo de ${round1(allowed * 100)} %.`)
            : criterion("MUSCLE_BALANCE", name, "NOT_MET", `${nameOf(topId)} concentra ${percent(topCount, totalAssignments)} % de la rutina; el máximo permitido es ${round1(allowed * 100)} %.`);
    }

    // 5. La rutina no se concentra en ejercicios de intensidad alta.
    private checkIntensityBalance(
        exercises: readonly Exercise[],
    ): IBalanceCriterionResult {
        const name = "Carga de intensidad controlada";
        const n = exercises.length;
        if (n < BALANCE_THRESHOLDS.minExercisesForIntensity) {
            return notEvaluable(
                "INTENSITY_BALANCE",
                name,
                `Se evalúa con ${BALANCE_THRESHOLDS.minExercisesForIntensity} ejercicios o más.`,
            );
        }
        const high = exercises.filter((e) => e.intensity === "ALTA").length;
        const max = BALANCE_THRESHOLDS.maxHighIntensityShare;
        return high / n <= max + 1e-9
            ? criterion("INTENSITY_BALANCE", name, "MET", `${percent(high, n)} % de los ejercicios son de intensidad alta (máximo ${round1(max * 100)} %).`)
            : criterion("INTENSITY_BALANCE", name, "NOT_MET", `${percent(high, n)} % de los ejercicios son de intensidad alta; el máximo es ${round1(max * 100)} %.`);
    }
}

function canSustainDemand(
    exercises: readonly Exercise[],
    demand: Readonly<Record<ExerciseTypeName, number>>,
): boolean {
    for (let mask = 1; mask < 1 << EXERCISE_TYPES.length; mask++) {
        const subset = EXERCISE_TYPES.filter((_, index) => mask & (1 << index));
        const needed = sum(subset.map((type) => demand[type]));
        if (needed === 0) continue;
        const available = exercises.filter((exercise) =>
            exercise.types.some((type) => subset.includes(type)),
        ).length;
        if (available < needed) return false;
    }
    return true;
}

function criterion(
    code: IBalanceCriterionResult["code"],
    name: string,
    status: IBalanceCriterionResult["status"],
    message: string,
): IBalanceCriterionResult {
    return { code, name, status, message };
}

function notEvaluable(
    code: IBalanceCriterionResult["code"],
    name: string,
    message: string,
): IBalanceCriterionResult {
    return criterion(code, name, "NOT_EVALUABLE", message);
}

function sum(values: readonly number[]): number {
    return values.reduce((acc, value) => acc + value, 0);
}

function round1(value: number): number {
    return Math.round(value * 10) / 10;
}

function percent(part: number, total: number): number {
    return total > 0 ? round1((part / total) * 100) : 0;
}

function ratio(part: number, total: number): number {
    return total > 0 ? part / total : 0;
}
