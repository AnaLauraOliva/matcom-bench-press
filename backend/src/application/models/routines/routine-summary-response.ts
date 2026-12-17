import type { AssignmentState } from "../../../domain/entities/assignments/assignment-state.js";
import {
    IGenerationParameters,
    IRoutineSummary,
} from "../../../domain/entities/routines/routine-summary.js";
import { IRoutineValidationResponse, toRoutineValidationResponse } from "../validation/routine-validation-response.js";

export interface IRoutineSummaryResponse {
    readonly id: number;
    readonly name: string;
    readonly date: Date;
    readonly idCreator: number;
    readonly creatorName: string;
    readonly parameters: IGenerationParameters;
    readonly programNames: string[];
    readonly assignedClientsCount: number;
    readonly creatorSpecialty: string;
    readonly automaticGeneration: boolean;
    // true si la rutina fue eliminada lógicamente. Se conserva por su
    // historial y progreso, pero no puede usarse ni reactivarse.
    readonly is_deleted: boolean;
    readonly validation: IRoutineValidationResponse;
    // Solo se envía cuando el actor es el cliente al que está asignada la
    // rutina: estado completo de la asignación.
    readonly assignmentState?: AssignmentState;
    // Atajo booleano derivado de assignmentState: true únicamente cuando el
    // estado es "Activo". Responde directamente a "¿está activa para mí?".
    readonly active?: boolean;
}

export function toRoutineSummaryResponse(
    summary: IRoutineSummary,
): IRoutineSummaryResponse {
    const response: IRoutineSummaryResponse = {
        id: summary.id,
        name: summary.name,
        date: summary.date,
        idCreator: summary.idCreator,
        creatorName: summary.creatorName,
        parameters: summary.parameters,
        programNames: summary.programNames,
        assignedClientsCount: summary.assignedClientsCount,
        creatorSpecialty: summary.creatorSpecialty,
        automaticGeneration: summary.automaticGeneration,
        is_deleted: summary.isDeleted,
        validation: toRoutineValidationResponse(summary.validation),
    };
    if (summary.assignmentState === undefined) return response;
    return {
        ...response,
        assignmentState: summary.assignmentState,
        active: summary.assignmentState === "Activo",
    };
}
