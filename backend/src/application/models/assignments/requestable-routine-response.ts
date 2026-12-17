import type {
    IRequestableRoutine,
    IRequestableRoutineProgram,
} from "../../../domain/entities/assignments/requestable-routine.js";

export interface IRequestableRoutineResponse {
    readonly id: number;
    readonly name: string;
    readonly exercises: readonly string[];
    readonly idCreator: number;
    readonly creatorName: string;
    readonly programs: readonly IRequestableRoutineProgram[];
}

export function toRequestableRoutineResponse(
    routine: IRequestableRoutine,
): IRequestableRoutineResponse {
    return {
        id: routine.id,
        name: routine.name,
        exercises: routine.exercises,
        idCreator: routine.idCreator,
        creatorName: routine.creatorName,
        programs: routine.programs,
    };
}
