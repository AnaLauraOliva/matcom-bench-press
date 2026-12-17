import type { RoutineCreationRequestPolicy } from "../../../../domain/policies/routine-creation-requests/routine-creation-request-policy.js";
import { RoutineCreationRequestAccessDeniedError } from "../../../errors/routine-creation-requests/routine-creation-request-errors.js";
import type {
    IRoutineCreationRequestDateRangeFilter,
    IRoutineCreationRequestFilters,
    IRoutineCreationRequestGateway,
} from "../../../gateways/routine-creation-requests/routine-creation-request-gateway.js";
import { toRoutineCreationRequestResponse } from "../../../models/routine-creation-requests/routine-creation-request-response.js";
import type {
    IListRoutineCreationRequestsInput,
    IListRoutineCreationRequestsInputBoundary,
    IListRoutineCreationRequestsOutputBoundary,
} from "./list-routine-creation-requests-boundaries.js";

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
): IRoutineCreationRequestDateRangeFilter | undefined {
    if (from === undefined && to === undefined) return undefined;
    return {
        from: from === undefined ? undefined : dayStart(from),
        to: to === undefined ? undefined : nextDayStart(to),
    };
}

// Lista las solicitudes de creación de rutinas visibles para el actor.
export class ListRoutineCreationRequestsInteractor
    implements IListRoutineCreationRequestsInputBoundary
{
    constructor(
        private readonly requests: IRoutineCreationRequestGateway,
        private readonly policy: RoutineCreationRequestPolicy,
    ) {}

    async execute(
        request: IListRoutineCreationRequestsInput,
        output: IListRoutineCreationRequestsOutputBoundary,
    ): Promise<void> {
        const { actor, date, dateFrom, dateTo } = request;

        if (!this.policy.canList(actor.role)) {
            output.presentFailure(
                new RoutineCreationRequestAccessDeniedError(
                    "Solo un administrador, un entrenador o un jefe de sala pueden consultar solicitudes de creación de rutinas.",
                ),
            );
            return;
        }

        const filters: IRoutineCreationRequestFilters = {
            search: request.search,
            headTrainerName: request.headTrainerName,
            message: request.message,
            programName: request.programName,
            state: request.state,
            date: date === undefined ? undefined : dayRange(date),
            dateRange: dateRange(dateFrom, dateTo),
            sortBy: request.sortBy,
            sortOrder: request.sortOrder,
        };

        const requests = await this.requests.findVisible(actor, filters);

        output.presentSuccess({
            requests: requests.map(toRoutineCreationRequestResponse),
        });
    }
}
