import type { RoutineAssignmentPolicy } from "../../../domain/policies/routine-assignment-policy.js";
import {
    AssignmentClientNotFoundError,
    ClientNotActiveError,
    RoutineAssignmentNotAllowedError,
    RoutineAssignmentNotFoundError,
} from "../../errors/routine-assignment-errors.js";
import type { IAssignableClientGateway } from "../../gateways/assignable-client-gateway.js";
import type { IRoutineAssignmentGateway } from "../../gateways/routine-assignment-gateway.js";
import type { RoutineAccessChecker } from "../../services/routine-access-checker.js";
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

        // 2.Puede ver la rutina?
        const access = await this.accessChecker.check(actor, routineId);
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }

        // 3.La asignación debe existir
        const current = await this.assignments.findOne(routineId, clientId);
        if (!current) {
            output.presentFailure(
                new RoutineAssignmentNotFoundError(routineId, clientId),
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
                output.presentFailure(new AssignmentClientNotFoundError(clientId));
                return;
            }
            if (!client.isActive) {
                output.presentFailure(new ClientNotActiveError(clientId));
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
                new RoutineAssignmentNotFoundError(routineId, clientId),
            );
            return;
        }

        output.presentSuccess({ routineId, clientId, state });
    }
}
