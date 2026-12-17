import { IRoutineValidationResult } from "../../../domain/entities/validation/routine-validation-result.js";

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
    routine: IRoutineValidationResult,
): IAcceptedRoutineResponse {
    return {
        id: routine.id,
        name: routine.name,
        validationDate: routine.validationDate,
        validator: routine.validator,
    };
}
