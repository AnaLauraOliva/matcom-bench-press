import {
    IGenerationParameters,
    IRoutineSummary,
} from "../../domain/entities/routine-summary.js";
import { IRoutineValidationResponse, toRoutineValidationResponse } from "./routine-validation-response.js";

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
    readonly validation: IRoutineValidationResponse;
}

export function toRoutineSummaryResponse(
    summary: IRoutineSummary,
): IRoutineSummaryResponse {
    return {
        id: summary.id,
        name: summary.name,
        date: summary.date,
        idCreator: summary.idCreator,
        creatorName: summary.creatorName,
        parameters: summary.parameters,
        programNames: summary.programNames,
        assignedClientsCount: summary.assignedClientsCount,
        creatorSpecialty: summary.creatorSpecialty,
        validation: toRoutineValidationResponse(summary.validation),
    };
}
