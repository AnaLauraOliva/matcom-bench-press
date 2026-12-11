import type { RoutineAssignmentPolicy } from "../../../domain/policies/routine-assignment-policy.js";
import {
    AssignmentClientNotFoundError,
    ClientRoutinesAccessDeniedError,
} from "../../errors/routine-assignment-errors.js";
import type { IAssignableClientGateway } from "../../gateways/assignable-client-gateway.js";
import type { IRoutineAssignmentGateway } from "../../gateways/routine-assignment-gateway.js";
import {
    type IClientAssignedRoutineResponse,
    toClientAssignedRoutineResponse,
} from "../../models/client-assigned-routine-response.js";
import type { RoutineAccessChecker } from "../../services/routine-access-checker.js";
import type {
    IListClientRoutinesInputBoundary,
    IListClientRoutinesOutputBoundary,
    IListClientRoutinesRequest,
} from "./list-client-routines-boundaries.js";

export class ListClientRoutinesInteractor
    implements IListClientRoutinesInputBoundary
{
    constructor(
        private readonly accessChecker: RoutineAccessChecker,
        private readonly assignmentPolicy: RoutineAssignmentPolicy,
        private readonly clients: IAssignableClientGateway,
        private readonly assignments: IRoutineAssignmentGateway,
    ) {}

    async execute(
        { actor, clientId, state }: IListClientRoutinesRequest,
        output: IListClientRoutinesOutputBoundary,
    ): Promise<void> {
        // 1.Solo ADMIN, TRAINER y HEAD_TRAINER
        if (!this.assignmentPolicy.canViewClientAssignments(actor)) {
            output.presentFailure(
                new ClientRoutinesAccessDeniedError(actor.role),
            );
            return;
        }

        // 2.El cliente debe existir (aunque tenga la cuenta desactivada: se ve su historial)
        const client = await this.clients.findById(clientId);
        if (!client) {
            output.presentFailure(new AssignmentClientNotFoundError(clientId));
            return;
        }

        // 3.Sus asignaciones, y de ellas solo las rutinas que el actor puede ver
        const assignments = await this.assignments.findByClient(clientId, state);
        const checked = await Promise.all(
            assignments.map(async (assignment) => ({
                assignment,
                access: await this.accessChecker.check(
                    actor,
                    assignment.routineId,
                ),
            })),
        );

        const routines: IClientAssignedRoutineResponse[] = [];
        for (const { assignment, access } of checked) {
            if (!access.granted) continue;
            routines.push(
                toClientAssignedRoutineResponse(access.routine, assignment.state),
            );
        }
        routines.sort(
            (a, b) => b.date.getTime() - a.date.getTime() || b.id - a.id,
        );

        output.presentSuccess({ clientId, routines });
    }
}
