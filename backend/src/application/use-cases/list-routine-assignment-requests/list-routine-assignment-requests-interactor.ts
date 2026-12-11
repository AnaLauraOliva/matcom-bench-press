import type { RoutineAssignmentRequestPolicy } from "../../../domain/policies/routine-assignment-request-policy.js";
import { RoutineAssignmentRequestAccessDeniedError } from "../../errors/routine-assignment-request-errors.js";
import type { IRoutineAssignmentRequestGateway } from "../../gateways/routine-assignment-request-gateway.js";
import { toRoutineAssignmentRequestResponse } from "../../models/routine-assignment-request-response.js";
import type {
    IListRoutineAssignmentRequestsInputBoundary,
    IListRoutineAssignmentRequestsOutputBoundary,
    IListRoutineAssignmentRequestsRequest,
} from "./list-routine-assignment-requests-boundaries.js";

// Convierte un día YYYY-MM-DD en el rango [inicio, inicio del día siguiente).
function dayRange(date: string): { gte: Date; lt: Date } {
    const gte = new Date(`${date}T00:00:00.000Z`);
    const lt = new Date(gte);
    lt.setUTCDate(lt.getUTCDate() + 1);
    return { gte, lt };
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
        const { actor, date } = request;

        if (!this.policy.canList(actor.role)) {
            output.presentFailure(
                new RoutineAssignmentRequestAccessDeniedError(),
            );
            return;
        }

        const requests = await this.requests.findVisible(actor, {
            date: date === undefined ? undefined : dayRange(date),
        });

        output.presentSuccess({
            requests: requests.map(toRoutineAssignmentRequestResponse),
        });
    }
}
