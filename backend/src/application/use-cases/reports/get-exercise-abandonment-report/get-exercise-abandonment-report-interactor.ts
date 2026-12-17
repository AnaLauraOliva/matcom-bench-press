import type { ExerciseAbandonmentReportPolicy } from "../../../../domain/policies/reports/exercise-abandonment-report-policy.js";
import { buildExerciseAbandonmentReport } from "../../../../domain/services/reports/exercise-abandonment-builder.js";
import type { IExerciseAbandonmentReportGateway } from "../../../gateways/reports/exercise-abandonment-report-gateway.js";
import { toExerciseAbandonmentReportResponse } from "../../../models/reports/exercise-abandonment-report-response.js";
import type {
    IGetExerciseAbandonmentReportInputBoundary,
    IGetExerciseAbandonmentReportOutputBoundary,
    IGetExerciseAbandonmentReportRequest,
} from "./get-exercise-abandonment-report-boundaries.js";

/**
 * Reporte de los ejercicios con mayor tasa de abandono. Un ejercicio está
 * abandonado para un cliente cuando lo realizó alguna vez y no lo ha vuelto a
 * hacer en el último mes; si nunca lo hizo, no se considera abandono.
 *
 * El CLIENT solo ve su propio top de ejercicios abandonados (máximo 10); el
 * personal del gimnasio ve el agregado de los programas a los que tiene acceso.
 */
export class GetExerciseAbandonmentReportInteractor
    implements IGetExerciseAbandonmentReportInputBoundary
{
    constructor(
        private readonly report: IExerciseAbandonmentReportGateway,
        private readonly policy: ExerciseAbandonmentReportPolicy,
        // Inyectable para poder fijar la fecha de referencia en las pruebas.
        private readonly now: () => Date = () => new Date(),
    ) {}

    async execute(
        { actor, programId, limit, sort }: IGetExerciseAbandonmentReportRequest,
        output: IGetExerciseAbandonmentReportOutputBoundary,
    ): Promise<void> {
        const scope = this.policy.scopeFor(actor);
        const exercises = await this.report.findExercises(scope, {
            programId,
        });

        // El CLIENT ve únicamente los ejercicios que abandonó y nunca más de 10.
        const effectiveLimit = Math.min(
            limit,
            this.policy.maxLimitFor(actor.role),
        );

        output.presentSuccess(
            toExerciseAbandonmentReportResponse(
                buildExerciseAbandonmentReport(
                    exercises,
                    this.now(),
                    effectiveLimit,
                    { onlyAbandoned: actor.role === "CLIENT", sort: sort ?? {} },
                ),
            ),
        );
    }
}
