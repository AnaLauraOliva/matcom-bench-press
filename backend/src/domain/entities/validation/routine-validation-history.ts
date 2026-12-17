import type { RoutineValidationStatus } from "../routines/routine-summary.js";

// Una entrada del historial de validación de una rutina. Se guarda el estado
// completo del evento: qué estado quedó, cuándo, quién lo hizo y las
// observaciones asociadas.
export interface IRoutineValidationHistoryEntry {
    readonly id: number;
    readonly routineId: number;
    readonly state: RoutineValidationStatus;
    readonly date: Date;
    readonly actorId: number;
    readonly actorName: string;
    readonly observations: string;
}
