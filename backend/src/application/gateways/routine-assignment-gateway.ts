import type { AssignmentState } from "../../domain/entities/assignment-state.js";
import type { IRoutineAssignment } from "../../domain/entities/routine-assignment.js";

// Resultados explícitos: los casos esperables no se lanzan
export type AssignRoutineResult =
    | "assigned"
    | "already-assigned"
    | "request-not-found";
export type ChangeAssignmentStateResult = "updated" | "not-found";

export interface IAssignRoutineOptions {
    // Si es true, la asignación exige que exista una solicitud pendiente del
    // cliente para la rutina y la consume en la misma transacción.
    readonly requireRequest?: boolean;
}

export interface IRoutineAssignmentGateway {
    exists(routineId: number, clientId: number): Promise<boolean>;
    assign(
        routineId: number,
        clientId: number,
        options?: IAssignRoutineOptions,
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
