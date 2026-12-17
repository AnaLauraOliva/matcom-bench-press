import {
    IMuscleGroup,
    ITrainingProgramDetail,
} from "../../../domain/entities/programs/program-detail.js";
import {
    IProgramSummaryResponse,
    toProgramSummaryResponse,
} from "./program-summary-response.js";

export interface IProgramDetailResponse extends IProgramSummaryResponse {
    readonly muscleGroups: IMuscleGroup[];
}

export function toProgramDetailResponse(
    program: ITrainingProgramDetail,
): IProgramDetailResponse {
    return {
        ...toProgramSummaryResponse(program),
        muscleGroups: program.muscleGroups,
    };
}
