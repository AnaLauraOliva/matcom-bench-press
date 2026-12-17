import type { RoutineAssignmentPolicy } from "../../../../domain/policies/assignments/routine-assignment-policy.js";
import {
    AssignmentClientNotFoundError,
    ClientNotActiveError,
    RoutineAssignmentNotAllowedError,
    RoutineAssignmentNotFoundError,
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
    IChangeAssignmentStateInputBoundary,
    IChangeAssignmentStateOutputBoundary,
    IChangeAssignmentStateRequest,
} from "./change-assignment-state-boundaries.js";

// Cambia el estado de una asignación. Desasignar = pasarla a "Inactivo":
// la fila no se borra para conservar las sesiones ya registradas
export class ChangeAssignmentStateInteractor
    implements IChangeAssignmentStateInputBoundary
{
    constructor(
        private readonly accessChecker: RoutineAccessChecker,
        private readonly assignmentPolicy: RoutineAssignmentPolicy,
        private readonly clients: IAssignableClientGateway,
        private readonly assignments: IRoutineAssignmentGateway,
        private readonly requests: IRoutineAssignmentRequestGateway,
    ) {}

    async execute(
        { actor, routineId, clientId, state }: IChangeAssignmentStateRequest,
        output: IChangeAssignmentStateOutputBoundary,
    ): Promise<void> {
        // 1.Su rol puede gestionar asignaciones?
        if (!this.assignmentPolicy.canAssign(actor)) {
            output.presentFailure(
                new RoutineAssignmentNotAllowedError(actor.role),
            );
            return;
        }

        // 2.Puede ver la rutina y no está eliminada lógicamente? Una rutina
        //   admite cambios de asignación ni puede reactivarse.
        const access = await this.accessChecker.checkUsable(
            actor,
            routineId,
            "cambiar una asignación",
        );
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }

        // 3.La asignación debe existir
        const current = await this.assignments.findOne(routineId, clientId);
        if (!current) {
            output.presentFailure(
                new RoutineAssignmentNotFoundError(),
            );
            return;
        }

        // 4.Mismo estado: operación idempotente, no se escribe nada
        if (current.state === state) {
            output.presentSuccess({ routineId, clientId, state });
            return;
        }

        // 5.Reactivar exige que el cliente tenga la cuenta activa
        //    (desasignar o completar sí se permite en cuentas desactivadas)
        if (state === "Activo") {
            const client = await this.clients.findById(clientId);
            if (!client) {
                output.presentFailure(new AssignmentClientNotFoundError());
                return;
            }
            if (!client.isActive) {
                output.presentFailure(new ClientNotActiveError());
                return;
            }

            // 6.Reactivar también exige un programa activo compartido: no se
            //   puede reactivar una rutina cuya única relación vigente sea con
            //   un programa inactivo o con una inscripción no activa. Se
            //   aplican las mismas reglas de permisos que en la asignación.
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
        }

        const result = await this.assignments.changeState(
            routineId,
            clientId,
            state,
        );
        if (result === "not-found") {
            output.presentFailure(
                new RoutineAssignmentNotFoundError(),
            );
            return;
        }

        output.presentSuccess({ routineId, clientId, state });
    }
}
