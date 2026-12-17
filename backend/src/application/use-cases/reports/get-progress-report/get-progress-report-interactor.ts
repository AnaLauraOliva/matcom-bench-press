import type { SessionPolicy } from "../../../../domain/policies/sessions/session-policy.js";
import { buildProgressReport } from "../../../../domain/services/reports/progress-report-builder.js";
import { ClientNotFoundError } from "../../../errors/programs/program-errors.js";
import { SessionAccessDeniedError } from "../../../errors/sessions/session-errors.js";
import type { IProgressReportGateway } from "../../../gateways/reports/progress-report-gateway.js";
import { toProgressReportResponse } from "../../../models/reports/progress-report-response.js";
import type {
    IGetProgressReportInputBoundary,
    IGetProgressReportOutputBoundary,
    IGetProgressReportRequest,
} from "./get-progress-report-boundaries.js";

/**
 * Consulta el progreso de los clientes a partir de las sesiones ejecutadas.
 * Un cliente solo puede consultar su propio progreso; los entrenadores ven
 * únicamente las sesiones de los programas donde tienen acceso.
 */
export class GetProgressReportInteractor
    implements IGetProgressReportInputBoundary
{
    constructor(
        private readonly report: IProgressReportGateway,
        private readonly policy: SessionPolicy,
    ) {}

    async execute(
        { actor, filters, recentLimit, sort }: IGetProgressReportRequest,
        output: IGetProgressReportOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canList(actor.role)) {
            output.presentFailure(new SessionAccessDeniedError());
            return;
        }

        if (!this.policy.canFilterByClient(actor, filters.clientId)) {
            output.presentFailure(
                new SessionAccessDeniedError(
                    "No tienes permiso para consultar el progreso de otro cliente.",
                ),
            );
            return;
        }

        // Un cliente siempre consulta su propio progreso, aunque no envíe clientId.
        const clientId =
            filters.clientId ??
            (actor.role === "CLIENT" ? actor.idUser : undefined);
        const scope = this.policy.scopeFor(actor);

        const client =
            clientId === undefined
                ? null
                : await this.report.findClient(scope, clientId);
        if (clientId !== undefined && client === null) {
            output.presentFailure(new ClientNotFoundError());
            return;
        }

        const sessionsFilters = { ...filters, clientId };
        const [sessions, programs] = await Promise.all([
            this.report.findSessions(scope, sessionsFilters),
            this.report.findPrograms(scope, sessionsFilters),
        ]);

        output.presentSuccess(
            toProgressReportResponse(
                buildProgressReport(
                    sessions,
                    client,
                    recentLimit,
                    programs,
                    filters.programId,
                    sort ?? {},
                ),
            ),
        );
    }
}
