import type { RoutineAssignmentRequestPolicy } from "../../../../domain/policies/assignments/routine-assignment-request-policy.js";
import { RoutineAssignmentRequestAccessDeniedError } from "../../../errors/assignments/routine-assignment-request-errors.js";
import type {
    IRoutineAssignmentRequestDateRangeFilter,
    IRoutineAssignmentRequestFilters,
    IRoutineAssignmentRequestGateway,
} from "../../../gateways/assignments/routine-assignment-request-gateway.js";
import { toRoutineAssignmentRequestResponse } from "../../../models/assignments/routine-assignment-request-response.js";
import type {
    IListRoutineAssignmentRequestsInputBoundary,
    IListRoutineAssignmentRequestsOutputBoundary,
    IListRoutineAssignmentRequestsRequest,
} from "./list-routine-assignment-requests-boundaries.js";

// Primer instante del día YYYY-MM-DD en UTC.
function dayStart(date: string): Date {
    return new Date(`${date}T00:00:00.000Z`);
}

// Primer instante del día siguiente: sirve como cota superior exclusiva.
function nextDayStart(date: string): Date {
    const next = dayStart(date);
    next.setUTCDate(next.getUTCDate() + 1);
    return next;
}

// Convierte un día YYYY-MM-DD en el rango [inicio, inicio del día siguiente).
function dayRange(date: string): { gte: Date; lt: Date } {
    return { gte: dayStart(date), lt: nextDayStart(date) };
}

// Convierte dateFrom/dateTo (ambos inclusive) en un rango con `to` exclusivo.
function dateRange(
    from: string | undefined,
    to: string | undefined,
): IRoutineAssignmentRequestDateRangeFilter | undefined {
    if (from === undefined && to === undefined) return undefined;
    return {
        from: from === undefined ? undefined : dayStart(from),
        to: to === undefined ? undefined : nextDayStart(to),
    };
}

// Historial de solicitudes pendientes visible para el actor.
export class ListRoutineAssignmentRequestsInteractor
    implements IListRoutineAssignmentRequestsInputBoundary
{
    constructor(
        private readonly requests: IRoutineAssignmentRequestGateway,
        private readonly policy: RoutineAssignmentRequestPolicy,
    ) {}

    async execute(
        request: IListRoutineAssignmentRequestsRequest,
        output: IListRoutineAssignmentRequestsOutputBoundary,
    ): Promise<void> {
        const { actor, date, dateFrom, dateTo } = request;

        if (!this.policy.canList(actor.role)) {
            output.presentFailure(
                new RoutineAssignmentRequestAccessDeniedError(),
            );
            return;
        }

        const filters: IRoutineAssignmentRequestFilters = {
            search: request.search,
            type: request.type,
            date: date === undefined ? undefined : dayRange(date),
            dateRange: dateRange(dateFrom, dateTo),
            sortBy: request.sortBy,
            sortOrder: request.sortOrder,
        };

        const requests = await this.requests.findVisible(actor, filters);

        output.presentSuccess({
            requests: requests.map(toRoutineAssignmentRequestResponse),
        });
    }
}
