// Estados de una solicitud para que se elabore una rutina nueva.
// - PENDIENTE: el jefe de sala la creó y nadie la ha atendido todavía.
// - ACEPTADA: un entrenador/jefe con permiso de generación (o un admin) la atendió.
// - CANCELADA: el jefe de sala creador o un admin la descartó.
export const ROUTINE_CREATION_REQUEST_STATES = [
    "PENDIENTE",
    "ACEPTADA",
    "CANCELADA",
] as const;
export type RoutineCreationRequestState =
    (typeof ROUTINE_CREATION_REQUEST_STATES)[number];

// Estados a los que se puede llevar una solicitud con el endpoint PATCH.
export const ROUTINE_CREATION_REQUEST_TARGET_STATES = [
    "ACEPTADA",
    "CANCELADA",
] as const;
export type RoutineCreationRequestTargetState =
    (typeof ROUTINE_CREATION_REQUEST_TARGET_STATES)[number];

export const INITIAL_ROUTINE_CREATION_REQUEST_STATE: RoutineCreationRequestState =
    "PENDIENTE";

export function isRoutineCreationRequestState(
    value: unknown,
): value is RoutineCreationRequestState {
    return (
        typeof value === "string" &&
        (ROUTINE_CREATION_REQUEST_STATES as readonly string[]).includes(value)
    );
}

export function isRoutineCreationRequestTargetState(
    value: unknown,
): value is RoutineCreationRequestTargetState {
    return (
        typeof value === "string" &&
        (ROUTINE_CREATION_REQUEST_TARGET_STATES as readonly string[]).includes(
            value,
        )
    );
}

// Programa al que pertenece la solicitud. Se devuelve id y nombre para que el
// frontend no tenga que resolver los identificadores.
export interface IRoutineCreationRequestProgram {
    readonly id: number;
    readonly name: string;
}

export interface IRoutineCreationRequest {
    readonly id: number;
    // Jefe de sala que creó la solicitud.
    readonly headTrainerId: number;
    readonly headTrainerName: string;
    readonly message: string;
    readonly programs: readonly IRoutineCreationRequestProgram[];
    readonly state: RoutineCreationRequestState;
    // Fecha en que se creó la solicitud.
    readonly date: Date;
}
