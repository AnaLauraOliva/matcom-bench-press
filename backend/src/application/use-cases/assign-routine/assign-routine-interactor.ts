import type { RoutineAssignmentPolicy } from "../../../domain/policies/routine-assignment-policy.js";
import {
    AssignmentClientNotFoundError,
    ClientNotActiveError,
    RoutineAlreadyAssignedError,
    RoutineAssignmentNotAllowedError,
    RoutineNotApprovedError,
} from "../../errors/routine-assignment-errors.js";
import {
    RoutineAssignmentPermissionDeniedError,
    RoutineAssignmentRequestNotFoundError,
    RoutineNotSharedWithClientError,
} from "../../errors/routine-assignment-request-errors.js";
import type { IAssignableClientGateway } from "../../gateways/assignable-client-gateway.js";
import type { IRoutineAssignmentGateway } from "../../gateways/routine-assignment-gateway.js";
import type { IRoutineAssignmentRequestGateway } from "../../gateways/routine-assignment-request-gateway.js";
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

        // 6.Un entrenador o jefe de sala solo acepta una solicitud real y debe
        //   atender TODOS los programas que comparten el cliente y la rutina.
        //   El ADMIN conserva la asignación directa.
        if (actor.role !== "ADMIN") {
            const sharedPrograms = await this.requests.findSharedPrograms(
                clientId,
                routineId,
            );
            if (sharedPrograms.length === 0) {
                output.presentFailure(
                    new RoutineNotSharedWithClientError(
                        routineId,
                        clientId,
                    ),
                );
                return;
            }
            if (
                !(await this.requests.hasPermissionInAllPrograms(
                    actor.idUser,
                    sharedPrograms,
                ))
            ) {
                output.presentFailure(
                    new RoutineAssignmentPermissionDeniedError(
                        routineId,
                        clientId,
                    ),
                );
                return;
            }
            if (!(await this.requests.exists(clientId, routineId))) {
                output.presentFailure(
                    new RoutineAssignmentRequestNotFoundError(
                        clientId,
                        routineId,
                    ),
                );
                return;
            }
        }

        // 7. La asignación consume la solicitud en la misma transacción.
        //    assign() también garantiza la unicidad ante peticiones simultáneas.
        const result = await this.assignments.assign(routineId, clientId, {
            requireRequest: actor.role !== "ADMIN",
        });
        if (result === "already-assigned") {
            output.presentFailure(
                new RoutineAlreadyAssignedError(routineId, clientId),
            );
            return;
        }
        if (result === "request-not-found") {
            output.presentFailure(
                new RoutineAssignmentRequestNotFoundError(
                    clientId,
                    routineId,
                ),
            );
            return;
        }

        output.presentSuccess({ routineId, clientId });
    }
}
