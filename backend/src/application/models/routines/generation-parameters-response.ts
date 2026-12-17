import { IGenerationParameters } from "../../../domain/entities/routines/routine-summary.js";

export interface IGenerationParametersResponse {
    readonly strength: number;
    readonly cardio: number;
    readonly flexibility: number;
    readonly exercisesNumber: number;
}

export function toGenerationParametersResponse(
    parameters: IGenerationParameters,
): IGenerationParametersResponse {
    return {
        strength: parameters.strength,
        cardio: parameters.cardio,
        flexibility: parameters.flexibility,
        exercisesNumber: parameters.exercisesNumber,
    };
}

// DTO de salida para el endpoint de parámetros y se reutiliza en
// el resumen de rutina
