import { ITrainingProgram } from "../../../domain/entities/programs/training-program.js";

export interface IProgramSummaryResponse {
    readonly programId: number;
    readonly name: string;
    readonly description: string;
    readonly objective: string;
    readonly active: boolean;
    readonly routineCount: number;
    readonly enrolledClientsCount: number;
    readonly attends: boolean;
}

export function toProgramSummaryResponse(
    program: ITrainingProgram,
): IProgramSummaryResponse {
    return {
        programId: program.programId,
        name: program.name,
        description: program.description,
        objective: program.objective,
        active: program.active,
        routineCount: program.routineCount,
        enrolledClientsCount: program.enrolledClientsCount,
        attends: program.attends,
    };
}
