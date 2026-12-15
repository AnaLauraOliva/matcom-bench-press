// Resultado de registrar la validación (aceptación o rechazo) de una rutina.

export type RoutineValidationOutcome =
    | "validated"
    | "not_found"
    | "already_validated";

export interface IRoutineValidationResultValidator {
    readonly id: number;
    readonly name: string;
}

export interface IRoutineValidationResult {
    readonly id: number;
    readonly name: string;
    readonly validationDate: Date;
    readonly validator: IRoutineValidationResultValidator;
    readonly approved: boolean;
    readonly observations: string;
}

export interface IRegisterRoutineValidationResult {
    readonly outcome: RoutineValidationOutcome;
    readonly routine: IRoutineValidationResult | null;
}
