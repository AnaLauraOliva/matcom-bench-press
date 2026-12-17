import type { AdjustmentPerformancePolicy } from "../../../../domain/policies/reports/adjustment-performance-policy.js";
import type { SessionPolicy } from "../../../../domain/policies/sessions/session-policy.js";
import type { AdjustmentPerformanceAnalyzer } from "../../../../domain/services/reports/adjustment-performance-analyzer.js";
import { ProgramAccessDeniedError, ProgramNotFoundError } from "../../../errors/shared/application-errors.js";
import type { IAdjustmentPerformanceGateway } from "../../../gateways/reports/adjustment-performance-gateway.js";
import type {
    IGetAdjustmentPerformanceInputBoundary,
    IGetAdjustmentPerformanceOutputBoundary,
    IGetAdjustmentPerformanceRequest,
} from "./get-adjustment-performance-boundaries.js";

export class GetAdjustmentPerformanceInteractor implements IGetAdjustmentPerformanceInputBoundary {
    constructor(
        private readonly performance: IAdjustmentPerformanceGateway,
        private readonly policy: AdjustmentPerformancePolicy,
        private readonly sessionPolicy: SessionPolicy,
        private readonly analyzer: AdjustmentPerformanceAnalyzer,
    ) {}

    async execute(
        { actor, filters, sort }: IGetAdjustmentPerformanceRequest,
        output: IGetAdjustmentPerformanceOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canView(actor.role)) {
            output.presentFailure(new ProgramAccessDeniedError());
            return;
        }

        const scope = this.sessionPolicy.scopeFor(actor);
        const programIds = await this.performance.findProgramIds(scope, filters.programId);

        if (filters.programId !== undefined && programIds.length === 0) {
            const exists = await this.performance.programExists(filters.programId);
            output.presentFailure(
                exists
                    ? new ProgramAccessDeniedError()
                    : new ProgramNotFoundError(),
            );
            return;
        }

        const clients = await this.performance.findAdjustedClients(programIds, filters);
        const sessions = await this.performance.findSessions(
            [...new Set(clients.map((c) => c.programId))],
            [...new Set(clients.map((c) => c.locationId))],
            filters,
        );

        output.presentSuccess(this.analyzer.analyze(clients, sessions, sort ?? {}));
    }
}
