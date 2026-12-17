import { IRoutineStructureData } from "../../../domain/entities/routines/routine-structure.js";
import { IRoutineSummary } from "../../../domain/entities/routines/routine-summary.js";
import {
    IRoutineBlockResponse,
    toRoutineBlockResponse,
} from "./routine-block-response.js";
import {
    IRoutineSummaryResponse,
    toRoutineSummaryResponse,
} from "./routine-summary-response.js";

export interface IRoutineDetailsResponse extends IRoutineSummaryResponse {
    readonly blocks: IRoutineBlockResponse[] | null;
    readonly hasStructure: boolean;
    readonly structureVersion: number | null;
}

export function toRoutineDetailsResponse(
    summary: IRoutineSummary,
    structure: IRoutineStructureData | null,
): IRoutineDetailsResponse {
    // El resumen ya incorpora `assignmentState`/`active` si la rutina se
    // consulta como cliente, así que el detalle conserva esa información.
    const base = toRoutineSummaryResponse(summary);
    if (structure == null)
        return {
            ...base,
            blocks: null,
            hasStructure: false,
            structureVersion: null,
        };
    return {
        ...base,
        blocks: structure.blocks.map(toRoutineBlockResponse),
        hasStructure: true,
        structureVersion: structure.version,
    };
}
