import type { EnrollmentRequestPolicy } from "../../../../domain/policies/enrollments/enrollment-request-policy.js";
import { EnrollmentRequestAccessDeniedError } from "../../../errors/enrollments/enrollment-request-errors.js";
import type {
    IEnrollmentRequestDateRangeFilter,
    IEnrollmentRequestFilters,
    IEnrollmentRequestGateway,
} from "../../../gateways/enrollments/enrollment-request-gateway.js";
import { toEnrollmentRequestResponse } from "../../../models/enrollments/enrollment-request-response.js";
import type {
    IListEnrollmentRequestsInputBoundary,
    IListEnrollmentRequestsOutputBoundary,
    IListEnrollmentRequestsRequest,
} from "./list-enrollment-requests-boundaries.js";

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
): IEnrollmentRequestDateRangeFilter | undefined {
    if (from === undefined && to === undefined) return undefined;
    return {
        from: from === undefined ? undefined : dayStart(from),
        to: to === undefined ? undefined : nextDayStart(to),
    };
}

// Historial de solicitudes pendientes visible para el actor.
export class ListEnrollmentRequestsInteractor
    implements IListEnrollmentRequestsInputBoundary
{
    constructor(
        private readonly requests: IEnrollmentRequestGateway,
        private readonly policy: EnrollmentRequestPolicy,
    ) {}

    async execute(
        request: IListEnrollmentRequestsRequest,
        output: IListEnrollmentRequestsOutputBoundary,
    ): Promise<void> {
        const { actor, date, dateFrom, dateTo } = request;

        if (!this.policy.canList(actor.role)) {
            output.presentFailure(new EnrollmentRequestAccessDeniedError());
            return;
        }

        const filters: IEnrollmentRequestFilters = {
            search: request.search,
            type: request.type,
            date: date === undefined ? undefined : dayRange(date),
            dateRange: dateRange(dateFrom, dateTo),
            sortBy: request.sortBy,
            sortOrder: request.sortOrder,
        };

        const requests = await this.requests.findVisible(actor, filters);

        output.presentSuccess({
            requests: requests.map(toEnrollmentRequestResponse),
        });
    }
}
