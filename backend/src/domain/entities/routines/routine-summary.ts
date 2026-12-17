// Representación de la rutina de la bd relacional

import type { AssignmentState } from "../assignments/assignment-state.js";

export const ROUTINE_VALIDATION_STATUSES = [
    "Pendiente",
    "Aprobada",
    "Rechazada",
] as const;

export type RoutineValidationStatus = (typeof ROUTINE_VALIDATION_STATUSES)[number]

export function isRoutineValidationStatus(value: unknown): value is RoutineValidationStatus{
    return typeof value === 'string' && (ROUTINE_VALIDATION_STATUSES as readonly string[]).includes(value);
}

export interface IRoutineValidation {
    readonly status: RoutineValidationStatus;
    readonly validatorId: number | null;
    readonly validatorName: string | null;
    readonly date: Date | null;
    readonly observations: string | null;
}
export interface IGenerationParameters {
    readonly exercisesNumber: number;
    readonly strength: number;
    readonly cardio: number;
    readonly flexibility: number;
}

export interface IRoutineSummary {
    readonly id: number;
    readonly name: string;
    readonly date: Date;
    readonly idCreator: number;
    readonly creatorName: string;
    readonly parameters: IGenerationParameters;
    readonly programNames: string[];
    readonly assignedClientsCount: number;
    readonly creatorSpecialty: string;
    // true si la rutina se creó con el generador automático, false si se
    // creó manualmente (o se editó manualmente desde su creación).
    readonly automaticGeneration: boolean;
    // true si la rutina fue eliminada lógicamente: se conserva para no perder
    // el progreso de los clientes, pero no admite operaciones ni puede
    // reactivarse.
    readonly isDeleted: boolean;
    readonly validation: IRoutineValidation;
    // Estado de la asignación de esta rutina al actor cuando es un cliente
    // (Activo, Inactivo o Completado). Para los demás roles queda ausente.
    readonly assignmentState?: AssignmentState;
}
