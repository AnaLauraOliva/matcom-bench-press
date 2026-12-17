import type {
    IValidatedRoutineEntry,
    IValidatedRoutineFilters,
    IValidatedRoutineRange,
    IValidationDailyCount,
    IValidatorInfo,
} from "../../../domain/entities/validation/validated-routine.js";

export interface IValidatedRoutinesPage {
    readonly entries: readonly IValidatedRoutineEntry[];
    // Total de validaciones que cumplen los filtros (sin paginar)
    readonly total: number;
}

export interface IValidatorRoutinesGateway {
    // Devuelve null si el id no corresponde a un jefe de sala
    findValidator(validatorId: number): Promise<IValidatorInfo | null>;
    findPage(
        validatorId: number,
        filters: IValidatedRoutineFilters,
    ): Promise<IValidatedRoutinesPage>;
    // Para el resumen: conteos por día y estado sobre TODO el conjunto filtrado
    countByDayAndState(
        validatorId: number,
        range: IValidatedRoutineRange,
    ): Promise<readonly IValidationDailyCount[]>;
}
