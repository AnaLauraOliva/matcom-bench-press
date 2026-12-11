import type { AssignmentState } from "./assignment-state.js";

// Una rutina asignada a un cliente.
export interface IRoutineAssignment {
    readonly routineId: number;
    readonly clientId: number;
    readonly state: AssignmentState;
}
