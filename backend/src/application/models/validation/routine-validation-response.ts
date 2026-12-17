import { IRoutineValidation } from "../../../domain/entities/routines/routine-summary.js";

export interface IRoutineValidationResponse {
    readonly status: "Pendiente" | "Aprobada" | "Rechazada";
    readonly date: Date | null;
    readonly validatorId: number | null;
    readonly validatorName: string | null;
    readonly observations: string | null;
}

export function toRoutineValidationResponse(
    validation: IRoutineValidation,
): IRoutineValidationResponse {
    return {
        status: validation.status,
        date: validation.date,
        validatorId: validation.validatorId,
        validatorName: validation.validatorName,
        observations: validation.observations,
    }
}