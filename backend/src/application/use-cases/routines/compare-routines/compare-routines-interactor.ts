import type { IRoutineSummary } from "../../../../domain/entities/routines/routine-summary.js";
import type { RoutineComparisonPolicy } from "../../../../domain/policies/routines/routine-comparison-policy.js";
import type { RoutineBalanceAnalyzer } from "../../../../domain/services/routines/routine-balance-analyzer.js";
import { RoutineComparisonNotAllowedError } from "../../../errors/routines/routine-comparison-errors.js";
import type { ExerciseGateway } from "../../../gateways/exercises/exercise-gateway.js";
import type { MuscleGroupGateway } from "../../../gateways/exercises/muscle-group-gateway.js";
import type { IRoutineCompositionGateway } from "../../../gateways/routines/routine-composition-gateway.js";
import { toRoutineComparisonItemResponse } from "../../../models/routines/routine-comparison-response.js";
import type { RoutineAccessChecker } from "../../../services/routines/routine-access-checker.js";
import type {
    ICompareRoutinesInputBoundary,
    ICompareRoutinesOutputBoundary,
    ICompareRoutinesRequest,
} from "./compare-routines-boundaries.js";

export class CompareRoutinesInteractor implements ICompareRoutinesInputBoundary {
    constructor(
        private readonly accessChecker: RoutineAccessChecker,
        private readonly comparisonPolicy: RoutineComparisonPolicy,
        private readonly compositions: IRoutineCompositionGateway,
        private readonly exercises: ExerciseGateway,
        private readonly muscleGroups: MuscleGroupGateway,
        private readonly analyzer: RoutineBalanceAnalyzer,
    ) {}

    async execute(
        { actor, routineIds }: ICompareRoutinesRequest,
        output: ICompareRoutinesOutputBoundary,
    ): Promise<void> {
        // 1.Solo el personal compara rutinas
        if (!this.comparisonPolicy.canCompare(actor)) {
            output.presentFailure(new RoutineComparisonNotAllowedError(actor.role));
            return;
        }

        // 2.Todas las rutinas deben existir y ser visibles para el actor
        //   (misma matriz de acceso que GET /api/routines/:id). Si una falla, falla todo
        const checks = await Promise.all(
            routineIds.map((id) =>
                this.accessChecker.checkUsable(actor, id, "comparar"),
            ),
        );
        const summaries: IRoutineSummary[] = [];
        for (const check of checks) {
            if (!check.granted) {
                output.presentFailure(check.failure);
                return;
            }
            summaries.push(check.routine);
        }

        // 3.Programas y ejercicios de cada rutina (una consulta para todas)
        const compositionList = await this.compositions.findByRoutineIds(routineIds);
        const compositionById = new Map(
            compositionList.map((composition) => [composition.routineId, composition]),
        );

        // 4.Datos del banco de ejercicios y nombres de los grupos musculares (por lotes)
        const exerciseIds = new Set<number>();
        for (const composition of compositionList) {
            composition.exerciseIds.forEach((id) => exerciseIds.add(id));
        }
        const exercises = await this.exercises.findByIds([...exerciseIds]);
        const exerciseById = new Map(exercises.map((exercise) => [exercise.id, exercise]));

        const groupIds = new Set<number>();
        for (const exercise of exercises) {
            exercise.muscleGroupIds.forEach((id) => groupIds.add(id));
        }
        for (const composition of compositionList) {
            for (const program of composition.programs) {
                program.muscleGroupIds.forEach((id) => groupIds.add(id));
            }
        }
        const groups = await this.muscleGroups.findByIds([...groupIds]);
        const muscleGroupNames = new Map(groups.map((group) => [group.id, group.name]));

        // 5.Análisis de cada rutina y comparación entre ellas
        const analyzed = summaries.map((summary) => {
            const composition = compositionById.get(summary.id);
            const ids = [...new Set(composition?.exerciseIds ?? [])];
            const resolved = ids.flatMap((id) => exerciseById.get(id) ?? []);
            const programs = composition?.programs ?? [];
            const analysis = this.analyzer.analyze({
                parameters: summary.parameters,
                programs,
                exercises: resolved,
                missingExerciseCount: ids.length - resolved.length,
                muscleGroupNames,
            });
            return { summary, programs, analysis };
        });

        output.presentSuccess({
            routines: analyzed.map(({ summary, programs, analysis }) =>
                toRoutineComparisonItemResponse(summary, programs, analysis),
            ),
            comparison: this.analyzer.compare(
                analyzed.map(({ summary, analysis }) => ({
                    routineId: summary.id,
                    analysis,
                })),
            ),
        });
    }
}
