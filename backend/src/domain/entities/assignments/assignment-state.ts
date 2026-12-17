// Estados de una rutina asignada a un cliente
// "Inactivo" es la baja (desasignar): no se borra la fila para conservar las sesiones
export const ASSIGNMENT_STATES = ["Activo", "Inactivo", "Completado"] as const;
export type AssignmentState = (typeof ASSIGNMENT_STATES)[number];

export const INITIAL_ASSIGNMENT_STATE: AssignmentState = "Activo";

export function isAssignmentState(value: unknown): value is AssignmentState {
    return (
        typeof value === "string" &&
        (ASSIGNMENT_STATES as readonly string[]).includes(value)
    );
}
