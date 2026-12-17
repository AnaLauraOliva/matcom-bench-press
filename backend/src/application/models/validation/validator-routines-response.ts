import type {
    IValidatedRoutineEntry,
    IValidationSummary,
    IValidatorInfo,
    ValidatedState,
} from "../../../domain/entities/validation/validated-routine.js";

export interface IValidatedRoutineResponse {
    readonly validationId: number;
    readonly routineId: number;
    readonly routineName: string;
    readonly programs: readonly { readonly id: number; readonly name: string }[];
    readonly state: ValidatedState;
    readonly validationDate: Date;
    readonly observations: string;
}

export interface IValidatorRoutinesResponse {
    readonly validator: { readonly id: number; readonly name: string | null };
    readonly validations: readonly IValidatedRoutineResponse[];
    readonly total: number;
    readonly page: number;
    readonly limit: number;
    readonly totalPages: number;
    readonly summary: IValidationSummary;
}

// Copia campo por campo: lo que no está aquí, no sale hacia el front
export function toValidatedRoutineResponse(
    entry: IValidatedRoutineEntry,
): IValidatedRoutineResponse {
    return {
        validationId: entry.validationId,
        routineId: entry.routineId,
        routineName: entry.routineName,
        programs: entry.programs.map(({ id, name }) => ({ id, name })),
        state: entry.state,
        validationDate: entry.date,
        observations: entry.observations,
    };
}

export function toValidatorResponse(validator: IValidatorInfo) {
    return { id: validator.id, name: validator.name };
}
