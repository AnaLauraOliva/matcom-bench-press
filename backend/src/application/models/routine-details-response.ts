import { IRoutineStructureData } from "../../domain/entities/routine-structure.js";
import { IRoutineSummary } from "../../domain/entities/routine-summary.js";
import {
    IRoutineBlockResponse,
    toRoutineBlockResponse,
} from "./routine-block-response.js";
import { IRoutineSummaryResponse } from "./routine-summary-response.js";
import { toRoutineValidationResponse } from "./routine-validation-response.js";

export interface IRoutineDetailsResponse extends IRoutineSummaryResponse {
    readonly blocks: IRoutineBlockResponse[] | null;
    readonly hasStructure: boolean;
    readonly structureVersion: number | null;
}

export function toRoutineDetailsResponse(
    summary: IRoutineSummary,
    structure: IRoutineStructureData | null,
): IRoutineDetailsResponse {
    if (structure == null)
        return {
            id: summary.id,
            name: summary.name,
            date: summary.date,
            idCreator: summary.idCreator,
            creatorName: summary.creatorName,
            parameters: summary.parameters,
            programNames: summary.programNames,
            assignedClientsCount: summary.assignedClientsCount,
            validation: toRoutineValidationResponse(summary.validation),
            creatorSpecialty: summary.creatorSpecialty,
            automaticGeneration: summary.automaticGeneration,
            blocks: null,
            hasStructure: false,
            structureVersion: null,
        };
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
        automaticGeneration: summary.automaticGeneration,
        validation: toRoutineValidationResponse(summary.validation),
        blocks: structure.blocks.map(toRoutineBlockResponse),
        hasStructure: true,
        structureVersion: structure.version,
    };
}
