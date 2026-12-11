// Resultado explícito de asignar: los casos esperables no se lanzan
export type AssignRoutineResult = "assigned" | "already-assigned";

export interface IRoutineAssignmentGateway {
    exists(routineId: number, clientId: number): Promise<boolean>;
    assign(routineId: number, clientId: number): Promise<AssignRoutineResult>;
}
