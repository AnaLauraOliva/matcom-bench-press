// Tipos de solicitud de asignación de rutina.
// - ASIGNAR: el cliente pide que se le asigne una rutina.
// - REASIGNAR: el cliente pide volver a una rutina que había dejado.
// - DESASIGNAR: el cliente pide la baja de una rutina.
export const ROUTINE_ASSIGNMENT_REQUEST_TYPES = [
    "ASIGNAR",
    "REASIGNAR",
    "DESASIGNAR",
] as const;
export type RoutineAssignmentRequestType =
    (typeof ROUTINE_ASSIGNMENT_REQUEST_TYPES)[number];

// Una fila pendiente del historial de solicitudes de asignación de rutinas.
export interface IRoutineAssignmentRequest {
    readonly id: number;
    readonly clientId: number;
    readonly clientName: string;
    readonly routineId: number;
    readonly routineName: string;
    // Fecha en que el cliente realizó la solicitud.
    readonly date: Date;
    readonly type: RoutineAssignmentRequestType;
}
