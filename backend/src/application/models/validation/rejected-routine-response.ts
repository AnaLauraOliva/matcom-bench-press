import { IRoutineValidationResult } from "../../../domain/entities/validation/routine-validation-result.js";

export interface IRejectedRoutineResponse {
    readonly id: number;
    readonly name: string;
    readonly validationDate: Date;
    readonly validator: {
        readonly id: number;
        readonly name: string;
    };
    readonly observations: string;
}

export function toRejectedRoutineResponse(
    routine: IRoutineValidationResult,
): IRejectedRoutineResponse {
    return {
        id: routine.id,
        name: routine.name,
        validationDate: routine.validationDate,
        validator: routine.validator,
        observations: routine.observations,
    };
}
