// Resultado de aceptar una rutina pendiente de validación.

export type AcceptRoutineOutcome =
    | "accepted"
    | "not_found"
    | "already_validated";

export interface IAcceptedRoutineValidator {
    readonly id: number;
    readonly name: string;
}

export interface IAcceptedRoutine {
    readonly id: number;
    readonly name: string;
    readonly validationDate: Date;
    readonly validator: IAcceptedRoutineValidator;
}
