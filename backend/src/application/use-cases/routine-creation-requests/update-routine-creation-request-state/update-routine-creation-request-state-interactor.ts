import {
    INITIAL_ROUTINE_CREATION_REQUEST_STATE,
    type IRoutineCreationRequest,
} from "../../../../domain/entities/routine-creation-requests/routine-creation-request.js";
import type { RoutineCreationRequestPolicy } from "../../../../domain/policies/routine-creation-requests/routine-creation-request-policy.js";
import {
    RoutineCreationRequestAccessDeniedError,
    RoutineCreationRequestInvalidTransitionError,
    RoutineCreationRequestNotFoundError,
} from "../../../errors/routine-creation-requests/routine-creation-request-errors.js";
import type { IRoutineCreationRequestGateway } from "../../../gateways/routine-creation-requests/routine-creation-request-gateway.js";
import { toRoutineCreationRequestResponse } from "../../../models/routine-creation-requests/routine-creation-request-response.js";
import type {
    IUpdateRoutineCreationRequestStateInput,
    IUpdateRoutineCreationRequestStateInputBoundary,
    IUpdateRoutineCreationRequestStateOutputBoundary,
} from "./update-routine-creation-request-state-boundaries.js";

// Acepta o cancela una solicitud de creación de rutina.
export class UpdateRoutineCreationRequestStateInteractor
    implements IUpdateRoutineCreationRequestStateInputBoundary
{
    constructor(
        private readonly requests: IRoutineCreationRequestGateway,
        private readonly policy: RoutineCreationRequestPolicy,
    ) {}

    async execute(
        {
            actor,
            requestId,
            state,
        }: IUpdateRoutineCreationRequestStateInput,
        output: IUpdateRoutineCreationRequestStateOutputBoundary,
    ): Promise<void> {
        const request = await this.requests.findById(requestId);
        if (request === null) {
            output.presentFailure(
                new RoutineCreationRequestNotFoundError(),
            );
            return;
        }

        // Solo las solicitudes pendientes admiten aceptación o cancelación.
        if (request.state !== INITIAL_ROUTINE_CREATION_REQUEST_STATE) {
            output.presentFailure(
                new RoutineCreationRequestInvalidTransitionError(),
            );
            return;
        }

        if (state === "CANCELADA") {
            if (!this.policy.canCancel(actor, request)) {
                output.presentFailure(
                    new RoutineCreationRequestAccessDeniedError(
                        "Solo el jefe de sala que creó la solicitud o un administrador pueden cancelarla.",
                    ),
                );
                return;
            }
        } else {
            if (!this.policy.canAccept(actor.role)) {
                output.presentFailure(
                    new RoutineCreationRequestAccessDeniedError(
                        "Solo un entrenador, un jefe de sala o un administrador pueden aceptar la solicitud.",
                    ),
                );
                return;
            }
            if (
                actor.role !== "ADMIN" &&
                !(await this.canGenerateInAllPrograms(actor.idUser, request))
            ) {
                output.presentFailure(
                    new RoutineCreationRequestAccessDeniedError(
                        "Debes tener permiso de generación en todos los programas de la solicitud para aceptarla.",
                    ),
                );
                return;
            }
        }

        const updated = await this.requests.changeState(
            requestId,
            INITIAL_ROUTINE_CREATION_REQUEST_STATE,
            state,
        );
        if (updated === null) {
            output.presentFailure(
                new RoutineCreationRequestInvalidTransitionError(),
            );
            return;
        }

        output.presentSuccess({
            request: toRoutineCreationRequestResponse(updated),
        });
    }

    private canGenerateInAllPrograms(
        trainerId: number,
        request: IRoutineCreationRequest,
    ): Promise<boolean> {
        return this.requests.hasGenerationPermissionInAll(
            trainerId,
            request.programs.map((program) => program.id),
        );
    }
}
