import type { RoutineAssignmentPolicy } from "../../../../domain/policies/assignments/routine-assignment-policy.js";
import {
    AssignmentClientNotFoundError,
    ClientRoutinesAccessDeniedError,
} from "../../../errors/assignments/routine-assignment-errors.js";
import type { IAssignableClientGateway } from "../../../gateways/assignments/assignable-client-gateway.js";
import type {
    ClientRoutineSortField,
    IRoutineAssignmentGateway,
} from "../../../gateways/assignments/routine-assignment-gateway.js";
import {
    type IClientAssignedRoutineResponse,
    toClientAssignedRoutineResponse,
} from "../../../models/assignments/client-assigned-routine-response.js";
import type { RoutineAccessChecker } from "../../../services/routines/routine-access-checker.js";
import type {
    IListClientRoutinesInputBoundary,
    IListClientRoutinesOutputBoundary,
    IListClientRoutinesRequest,
} from "./list-client-routines-boundaries.js";

// Valor comparable de cada campo visible de una rutina asignada.
function clientRoutineSortValue(
    routine: IClientAssignedRoutineResponse,
    field: ClientRoutineSortField,
): string | number | boolean | Date | null {
    switch (field) {
        case "id":
            return routine.id;
        case "name":
            return routine.name;
        case "date":
            return routine.date;
        case "creatorName":
            return routine.creatorName;
        case "creatorSpecialty":
            return routine.creatorSpecialty;
        case "assignedClientsCount":
            return routine.assignedClientsCount;
        case "automaticGeneration":
            return routine.automaticGeneration;
        case "strength":
            return routine.parameters.strength;
        case "cardio":
            return routine.parameters.cardio;
        case "flexibility":
            return routine.parameters.flexibility;
        case "exercisesNumber":
            return routine.parameters.exercisesNumber;
        case "validationDate":
            return routine.validation.date;
        case "validationStatus":
            return routine.validation.status;
        case "validatorName":
            return routine.validation.validatorName;
        case "validationObservations":
            return routine.validation.observations;
        case "is_deleted":
            return routine.is_deleted;
        case "assignmentState":
            return routine.assignmentState;
        case "active":
            return routine.active ?? false;
    }
}

function compareSortValues(
    a: string | number | boolean | Date | null,
    b: string | number | boolean | Date | null,
): number {
    if (a === b) return 0;
    // Los valores nulos se mantienen al final en ambos sentidos.
    if (a === null) return 1;
    if (b === null) return -1;
    if (a instanceof Date && b instanceof Date) {
        return a.getTime() - b.getTime();
    }
    if (typeof a === "number" && typeof b === "number") return a - b;
    if (typeof a === "boolean" && typeof b === "boolean") {
        return Number(a) - Number(b);
    }
    return String(a).localeCompare(String(b), "es", { sensitivity: "base" });
}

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
        {
            actor,
            clientId,
            state,
            sortBy,
            sortOrder,
        }: IListClientRoutinesRequest,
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
            output.presentFailure(new AssignmentClientNotFoundError());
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
        if (sortBy === undefined) {
            // Por defecto, la más reciente primero.
            routines.sort(
                (a, b) => b.date.getTime() - a.date.getTime() || b.id - a.id,
            );
        } else {
            const direction = sortOrder === "desc" ? -1 : 1;
            routines.sort(
                (a, b) =>
                    compareSortValues(
                        clientRoutineSortValue(a, sortBy),
                        clientRoutineSortValue(b, sortBy),
                    ) *
                        direction ||
                    b.date.getTime() - a.date.getTime() ||
                    b.id - a.id,
            );
        }

        output.presentSuccess({ clientId, routines });
    }
}
