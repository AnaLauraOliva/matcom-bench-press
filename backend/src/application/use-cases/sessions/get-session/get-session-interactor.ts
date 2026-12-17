import type { SessionPolicy } from "../../../../domain/policies/sessions/session-policy.js";
import {
    SessionAccessDeniedError,
    SessionNotFoundError,
} from "../../../errors/sessions/session-errors.js";
import type { ITrainingSessionGateway } from "../../../gateways/sessions/training-session-gateway.js";
import { toTrainingSessionResponse } from "../../../models/sessions/training-session-response.js";
import type {
    IGetSessionInputBoundary,
    IGetSessionOutputBoundary,
    IGetSessionRequest,
} from "./get-session-boundaries.js";

/** Obtiene el detalle de una sesión de entrenamiento si el actor tiene permiso de verla. */
export class GetSessionInteractor implements IGetSessionInputBoundary {
    constructor(
        private readonly sessions: ITrainingSessionGateway,
        private readonly policy: SessionPolicy,
    ) {}

    async execute(
        { actor, sessionId }: IGetSessionRequest,
        output: IGetSessionOutputBoundary,
    ): Promise<void> {
        const found = await this.sessions.findByIdWithAccess(actor, sessionId);
        if (!found) {
            output.presentFailure(new SessionNotFoundError());
            return;
        }

        const allowed = this.policy.canView(actor, {
            clientId: found.session.clientId,
            hasGenerationPermission: found.hasGenerationPermission,
            hasValidationPermission: found.hasValidationPermission,
        });
        if (!allowed) {
            output.presentFailure(new SessionAccessDeniedError());
            return;
        }

        output.presentSuccess({
            session: toTrainingSessionResponse(found.session),
        });
    }
}
