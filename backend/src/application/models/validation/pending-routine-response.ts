import {
    IPendingRoutine,
    IPendingRoutineCreator,
    IPendingRoutineProgram,
} from "../../../domain/entities/validation/pending-routine.js";

export interface IPendingRoutineResponse {
    readonly id: number;
    readonly name: string;
    readonly program: IPendingRoutineProgram;
    readonly creator: IPendingRoutineCreator;
    readonly date: Date;
}

export function toPendingRoutineResponse(
    routine: IPendingRoutine,
): IPendingRoutineResponse {
    return {
        id: routine.id,
        name: routine.name,
        program: routine.program,
        creator: routine.creator,
        date: routine.date,
    };
}
