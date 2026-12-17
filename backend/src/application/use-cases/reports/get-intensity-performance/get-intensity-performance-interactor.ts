import type { IntensityPerformancePolicy } from "../../../../domain/policies/reports/intensity-performance-policy.js";
import type { SessionPolicy } from "../../../../domain/policies/sessions/session-policy.js";
import type { IntensityPerformanceAnalyzer } from "../../../../domain/services/reports/intensity-performance-analyzer.js";
import { ProgramAccessDeniedError, ProgramNotFoundError } from "../../../errors/shared/application-errors.js";
import type { IIntensityPerformanceGateway } from "../../../gateways/reports/intensity-performance-gateway.js";
import { toIntensityPerformanceResponse } from "../../../models/reports/intensity-performance-response.js";
import type {
    IGetIntensityPerformanceInputBoundary,
    IGetIntensityPerformanceOutputBoundary,
    IGetIntensityPerformanceRequest,
} from "./get-intensity-performance-boundaries.js";

export class GetIntensityPerformanceInteractor implements IGetIntensityPerformanceInputBoundary {
    constructor(
        private readonly performance: IIntensityPerformanceGateway,
        private readonly policy: IntensityPerformancePolicy,
        private readonly sessionPolicy: SessionPolicy,
        private readonly analyzer: IntensityPerformanceAnalyzer,
    ) {}

    async execute(
        { actor, filters, sort }: IGetIntensityPerformanceRequest,
        output: IGetIntensityPerformanceOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canView(actor.role)) {
            output.presentFailure(new ProgramAccessDeniedError());
            return;
        }

        // Mismo alcance que el reporte de progreso: cada quien ve sus programas
        const scope = this.sessionPolicy.scopeFor(actor);
        const programs = await this.performance.findPrograms(scope, filters.programId);

        if (filters.programId !== undefined && programs.length === 0) {
            const exists = await this.performance.programExists(filters.programId);
            output.presentFailure(
                exists
                    ? new ProgramAccessDeniedError()
                    : new ProgramNotFoundError(),
            );
            return;
        }

        const sessions = await this.performance.findSessions(
            programs.map((program) => program.id),
            filters,
        );

        output.presentSuccess(
            toIntensityPerformanceResponse(this.analyzer.analyze(programs, sessions, sort ?? {})),
        );
    }
}
