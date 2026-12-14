import type { IRoutinePerformanceFilters } from "../../../domain/entities/routine-performance.js";
import type { RoutineAccessPolicy } from "../../../domain/policies/routine-access-policy.js";
import type { SessionPolicy } from "../../../domain/policies/session-policy.js";
import type { RoutinePerformanceAnalyzer } from "../../../domain/services/routine-performance-analyzer.js";
import {
    ProgramAccessDeniedError,
    ProgramNotFoundError,
    RoutineAccessDeniedError,
    RoutineNotFoundError,
} from "../../errors/application-errors.js";
import { ClientNotFoundError } from "../../errors/program-errors.js";
import { SessionAccessDeniedError } from "../../errors/session-errors.js";
import type { IRoutinePerformanceGateway } from "../../gateways/routine-performance-gateway.js";
import { toRoutinePerformanceResponse } from "../../models/routine-performance-response.js";
import type {
    IGetRoutinePerformanceInputBoundary,
    IGetRoutinePerformanceOutputBoundary,
    IGetRoutinePerformanceRequest,
} from "./get-routine-performance-boundaries.js";

/**
 * Consulta el desempeño de los clientes en las rutinas, clasificando los ejercicios
 * por nivel de intensidad y comparando sus tasas de finalización.
 */
export class GetRoutinePerformanceInteractor
    implements IGetRoutinePerformanceInputBoundary
{
    constructor(
        private readonly gateway: IRoutinePerformanceGateway,
        private readonly sessionPolicy: SessionPolicy,
        private readonly routinePolicy: RoutineAccessPolicy,
        private readonly analyzer: RoutinePerformanceAnalyzer,
    ) {}

    async execute(
        { actor, filters, sort }: IGetRoutinePerformanceRequest,
        output: IGetRoutinePerformanceOutputBoundary,
    ): Promise<void> {
        if (!this.sessionPolicy.canList(actor.role)) {
            output.presentFailure(new SessionAccessDeniedError());
            return;
        }

        if (!this.sessionPolicy.canFilterByClient(actor, filters.clientId)) {
            output.presentFailure(
                new SessionAccessDeniedError(
                    "No tienes permiso para consultar el desempeño de otro cliente.",
                ),
            );
            return;
        }

        const scope = this.sessionPolicy.scopeFor(actor);
        const clientId =
            filters.clientId ?? (actor.role === "CLIENT" ? actor.idUser : undefined);

        if (filters.programId !== undefined) {
            const programExists = await this.gateway.programExists(filters.programId);
            if (!programExists) {
                output.presentFailure(new ProgramNotFoundError(filters.programId));
                return;
            }
            if (scope.kind === "programs") {
                const hasAccess = await this.gateway.hasProgramAccess(
                    scope,
                    filters.programId,
                );
                if (!hasAccess) {
                    output.presentFailure(new ProgramAccessDeniedError(filters.programId));
                    return;
                }
            }
        }

        if (filters.routineId !== undefined) {
            const routineAccess = await this.gateway.checkRoutineAccess(
                actor,
                filters.routineId,
            );
            if (!routineAccess.exists) {
                output.presentFailure(new RoutineNotFoundError(filters.routineId));
                return;
            }
            if (!this.routinePolicy.canAccess(actor, routineAccess.facts)) {
                output.presentFailure(new RoutineAccessDeniedError(filters.routineId));
                return;
            }
        }

        if (clientId !== undefined) {
            const clientExists = await this.gateway.clientExistsInScope(scope, clientId);
            if (!clientExists) {
                output.presentFailure(new ClientNotFoundError(clientId));
                return;
            }
        }

        const scopedFilters: IRoutinePerformanceFilters = {
            ...filters,
            clientId,
        };

        const routines = await this.gateway.findRoutines(scope, scopedFilters);
        const sessions = await this.gateway.findSessions(
            scope,
            routines.map((routine) => routine.id),
            scopedFilters,
        );

        output.presentSuccess(
            toRoutinePerformanceResponse(
                this.analyzer.analyze(routines, sessions, sort),
            ),
        );
    }
}
