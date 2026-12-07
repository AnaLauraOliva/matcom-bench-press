import { ITrainingProgram, ITrainingProgramPermission } from "../../domain/entities/training-program.js";

export interface IProgramSummaryResponse {
    readonly programId: number;
    readonly name: string;
    readonly active: boolean;
    readonly objetive: string;
    readonly description: string;
    readonly routineCount: number;
    readonly permissions: ITrainingProgramPermission;
    readonly enrolledClientsCount: number;
}

export function toProgramSummaryResponse(program: ITrainingProgram): IProgramSummaryResponse {
    return {
        programId: program.programId,
        name: program.name,
        active: program.active,
        objetive: program.objetive,
        description: program.description,
        routineCount: program.routineCount,
        permissions: program.permissions,
        enrolledClientsCount: program.enrolledClientsCount,
    };
}