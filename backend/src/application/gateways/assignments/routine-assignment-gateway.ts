import type { AssignmentState } from "../../../domain/entities/assignments/assignment-state.js";
import type { IRoutineAssignment } from "../../../domain/entities/assignments/routine-assignment.js";

// Campos por los que se puede ordenar el listado de rutinas de un cliente.
export const CLIENT_ROUTINE_SORT_FIELDS = [
    "id",
    "name",
    "date",
    "creatorName",
    "creatorSpecialty",
    "assignedClientsCount",
    "automaticGeneration",
    "strength",
    "cardio",
    "flexibility",
    "exercisesNumber",
    "validationDate",
    "validationStatus",
    "validatorName",
    "validationObservations",
    "is_deleted",
    "assignmentState",
    "active",
] as const;
export type ClientRoutineSortField =
    (typeof CLIENT_ROUTINE_SORT_FIELDS)[number];

// Resultados explícitos: los casos esperables no se lanzan
export type AssignRoutineResult =
    | "assigned"
    | "already-assigned"
    | "routine-inactive";
export type ChangeAssignmentStateResult = "updated" | "not-found";

export interface IRoutineAssignmentGateway {
    exists(routineId: number, clientId: number): Promise<boolean>;
    assign(
        routineId: number,
        clientId: number,
    ): Promise<AssignRoutineResult>;
    findOne(
        routineId: number,
        clientId: number,
    ): Promise<IRoutineAssignment | null>;
    // Las asignaciones de un cliente, opcionalmente filtradas por estado
    findByClient(
        clientId: number,
        state?: AssignmentState,
    ): Promise<readonly IRoutineAssignment[]>;
    changeState(
        routineId: number,
        clientId: number,
        state: AssignmentState,
    ): Promise<ChangeAssignmentStateResult>;
}
