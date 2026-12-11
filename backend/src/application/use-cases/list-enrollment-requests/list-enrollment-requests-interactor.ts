import type { EnrollmentRequestPolicy } from "../../../domain/policies/enrollment-request-policy.js";
import { EnrollmentRequestAccessDeniedError } from "../../errors/enrollment-request-errors.js";
import type { IEnrollmentRequestGateway } from "../../gateways/enrollment-request-gateway.js";
import { toEnrollmentRequestResponse } from "../../models/enrollment-request-response.js";
import type {
    IListEnrollmentRequestsInputBoundary,
    IListEnrollmentRequestsOutputBoundary,
    IListEnrollmentRequestsRequest,
} from "./list-enrollment-requests-boundaries.js";

// Convierte un día YYYY-MM-DD en el rango [inicio, inicio del día siguiente).
function dayRange(date: string): { gte: Date; lt: Date } {
    const gte = new Date(`${date}T00:00:00.000Z`);
    const lt = new Date(gte);
    lt.setUTCDate(lt.getUTCDate() + 1);
    return { gte, lt };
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
        const { actor, date } = request;

        if (!this.policy.canList(actor.role)) {
            output.presentFailure(new EnrollmentRequestAccessDeniedError());
            return;
        }

        const requests = await this.requests.findVisible(actor, {
            date: date === undefined ? undefined : dayRange(date),
        });

        output.presentSuccess({
            requests: requests.map(toEnrollmentRequestResponse),
        });
    }
}
