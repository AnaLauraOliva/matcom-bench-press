import { IAcceptedRoutine } from "../../domain/entities/accepted-routine.js";

export interface IAcceptedRoutineResponse {
    readonly id: number;
    readonly name: string;
    readonly validationDate: Date;
    readonly validator: {
        readonly id: number;
        readonly name: string;
    };
}

export function toAcceptedRoutineResponse(
    routine: IAcceptedRoutine,
): IAcceptedRoutineResponse {
    return {
        id: routine.id,
        name: routine.name,
        validationDate: routine.validationDate,
        validator: routine.validator,
    };
}
