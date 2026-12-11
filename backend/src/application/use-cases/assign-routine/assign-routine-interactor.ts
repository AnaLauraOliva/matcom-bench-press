import type { RoutineAssignmentPolicy } from "../../../domain/policies/routine-assignment-policy.js";
import {
    AssignmentClientNotFoundError,
    ClientNotActiveError,
    RoutineAlreadyAssignedError,
    RoutineAssignmentNotAllowedError,
    RoutineNotApprovedError,
} from "../../errors/routine-assignment-errors.js";
import type { IAssignableClientGateway } from "../../gateways/assignable-client-gateway.js";
import type { IRoutineAssignmentGateway } from "../../gateways/routine-assignment-gateway.js";
import type { RoutineAccessChecker } from "../../services/routine-access-checker.js";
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

        // 2.Puede ver la rutina? (mismo control que el resto de casos de uso de rutinas)
        const access = await this.accessChecker.check(actor, routineId);
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }

        // 3.Solo rutinas aprobadas
        if (!this.assignmentPolicy.isAssignable(access.routine.validation.status)) {
            output.presentFailure(new RoutineNotApprovedError(routineId));
            return;
        }

        // 4.El destino debe ser un cliente con la cuenta activa
        const client = await this.clients.findById(clientId);
        if (!client) {
            output.presentFailure(new AssignmentClientNotFoundError(clientId));
            return;
        }
        if (!client.isActive) {
            output.presentFailure(new ClientNotActiveError(clientId));
            return;
        }

        // 5.Sin duplicados: primero se consulta...
        if (await this.assignments.exists(routineId, clientId)) {
            output.presentFailure(
                new RoutineAlreadyAssignedError(routineId, clientId),
            );
            return;
        }

        // ...y además assign() lo vuelve a garantizar ante peticiones simultáneas
        const result = await this.assignments.assign(routineId, clientId);
        if (result === "already-assigned") {
            output.presentFailure(
                new RoutineAlreadyAssignedError(routineId, clientId),
            );
            return;
        }

        output.presentSuccess({ routineId, clientId });
    }
}
