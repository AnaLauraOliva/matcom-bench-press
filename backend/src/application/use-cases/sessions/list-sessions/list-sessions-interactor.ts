import type { SessionPolicy } from "../../../../domain/policies/sessions/session-policy.js";
import { SessionAccessDeniedError } from "../../../errors/sessions/session-errors.js";
import type { ITrainingSessionGateway } from "../../../gateways/sessions/training-session-gateway.js";
import { toTrainingSessionResponse } from "../../../models/sessions/training-session-response.js";
import type {
    IListSessionsInputBoundary,
    IListSessionsOutputBoundary,
    IListSessionsRequest,
} from "./list-sessions-boundaries.js";

/** Lista el historial de sesiones de entrenamiento según el alcance de acceso del actor. */
export class ListSessionsInteractor implements IListSessionsInputBoundary {
    constructor(
        private readonly sessions: ITrainingSessionGateway,
        private readonly policy: SessionPolicy,
    ) {}

    async execute(
        { actor, filters }: IListSessionsRequest,
        output: IListSessionsOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canList(actor.role)) {
            output.presentFailure(new SessionAccessDeniedError());
            return;
        }

        if (!this.policy.canFilterByClient(actor, filters.clientId)) {
            output.presentFailure(
                new SessionAccessDeniedError(
                    "No tienes permiso para consultar las sesiones de otro cliente.",
                ),
            );
            return;
        }

        const page = await this.sessions.findManyByScope(
            this.policy.scopeFor(actor),
            filters,
        );

        output.presentSuccess({
            items: page.items.map(toTrainingSessionResponse),
            page: filters.page,
            limit: filters.limit,
            total: page.total,
            totalPages: Math.ceil(page.total / filters.limit),
        });
    }
}
