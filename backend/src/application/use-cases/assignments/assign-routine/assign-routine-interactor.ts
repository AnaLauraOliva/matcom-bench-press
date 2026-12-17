import type { RoutineAssignmentPolicy } from "../../../../domain/policies/assignments/routine-assignment-policy.js";
import { RoutineInactiveError } from "../../../errors/shared/application-errors.js";
import {
    AssignmentClientNotFoundError,
    ClientNotActiveError,
    RoutineAlreadyAssignedError,
    RoutineAssignmentNotAllowedError,
    RoutineNotApprovedError,
} from "../../../errors/assignments/routine-assignment-errors.js";
import {
    RoutineAssignmentPermissionDeniedError,
    RoutineNotSharedWithClientError,
} from "../../../errors/assignments/routine-assignment-request-errors.js";
import type { IAssignableClientGateway } from "../../../gateways/assignments/assignable-client-gateway.js";
import type { IRoutineAssignmentGateway } from "../../../gateways/assignments/routine-assignment-gateway.js";
import type { IRoutineAssignmentRequestGateway } from "../../../gateways/assignments/routine-assignment-request-gateway.js";
import type { RoutineAccessChecker } from "../../../services/routines/routine-access-checker.js";
import type {
    IAssignRoutineInputBoundary,
    IAssignRoutineOutputBoundary,
    IAssignRoutineRequest,
} from "./assign-routine-boundaries.js";

export class AssignRoutineInteractor implements IAssignRoutineInputBoundary {
    constructor(
        private readonly accessChecker: RoutineAccessChecker,
        private readonly assignmentPolicy: RoutineAssignmentPolicy,
        private readonly clients: IAssignableClientGateway,
        private readonly assignments: IRoutineAssignmentGateway,
        private readonly requests: IRoutineAssignmentRequestGateway,
    ) {}

    async execute(
        { actor, routineId, clientId }: IAssignRoutineRequest,
        output: IAssignRoutineOutputBoundary,
    ): Promise<void> {
        // 1.Su rol puede asignar rutinas?
        if (!this.assignmentPolicy.canAssign(actor)) {
            output.presentFailure(
                new RoutineAssignmentNotAllowedError(actor.role),
            );
            return;
        }

        // 2.Puede ver la rutina y está activa? (mismo control que el resto de
        //   casos de uso de rutinas)
        const access = await this.accessChecker.checkUsable(
            actor,
            routineId,
            "asignar",
        );
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }

        // 3.Solo rutinas aprobadas
        if (!this.assignmentPolicy.isAssignable(access.routine.validation.status)) {
            output.presentFailure(new RoutineNotApprovedError());
            return;
        }

        // 4.El destino debe ser un cliente con la cuenta activa
        const client = await this.clients.findById(clientId);
        if (!client) {
            output.presentFailure(new AssignmentClientNotFoundError());
            return;
        }
        if (!client.isActive) {
            output.presentFailure(new ClientNotActiveError());
            return;
        }

        // 5.Sin duplicados: primero se consulta...
        if (await this.assignments.exists(routineId, clientId)) {
            output.presentFailure(
                new RoutineAlreadyAssignedError(),
            );
            return;
        }

        // 6. La rutina debe compartir al menos un programa activo con el
        //   cliente. La intersección exige una inscripción Activa en un
        //   programa activo. Aplica también al ADMIN: no se asigna a un
        //   programa inactivo ni a un cliente dado de baja.
        const sharedPrograms = await this.requests.findSharedPrograms(
            clientId,
            routineId,
        );
        if (sharedPrograms.length === 0) {
            output.presentFailure(
                new RoutineNotSharedWithClientError(),
            );
            return;
        }

        // Un TRAINER o HEAD_TRAINER además debe atender TODOS los programas
        // que comparten el cliente y la rutina. La solicitud pendiente es
        // opcional; si existe, se consume al asignar. El ADMIN no necesita
        // permisos de generación o validación.
        if (
            actor.role !== "ADMIN" &&
            !(await this.requests.hasPermissionInAllPrograms(
                actor.idUser,
                sharedPrograms,
            ))
        ) {
            output.presentFailure(
                new RoutineAssignmentPermissionDeniedError(),
            );
            return;
        }

        // 7. La asignación consume la solicitud si existe y garantiza la
        //    unicidad ante peticiones simultáneas.
        const result = await this.assignments.assign(routineId, clientId);
        if (result === "routine-inactive") {
            output.presentFailure(new RoutineInactiveError("asignar"));
            return;
        }
        if (result === "already-assigned") {
            output.presentFailure(
                new RoutineAlreadyAssignedError(),
            );
            return;
        }

        output.presentSuccess({ routineId, clientId });
    }
}
