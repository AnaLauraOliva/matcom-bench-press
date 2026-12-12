// Una asignación tal como la entrega el almacenamiento (el estado es texto libre en la BD)
export interface IRoutineAssignmentRecord {
    readonly idRoutine: number;
    readonly idClient: number;
    readonly state: string;
}

export interface IAssignRoutineDataOptions {
    // Si es true, exige y consume una solicitud pendiente de asignación.
    readonly requireRequest?: boolean;
}

export type AssignRoutineDataResult =
    | "assigned"
    | "already-assigned"
    | "request-not-found";

export interface IRoutineAssignmentDataSource {
    exists(idRoutine: number, idClient: number): Promise<boolean>;
    // Devuelve false si ya existía la asignación (clave única repetida)
    insert(idRoutine: number, idClient: number): Promise<boolean>;
    // Asigna la rutina y, si existe, elimina la solicitud pendiente en la misma transacción.
    assign(
        idRoutine: number,
        idClient: number,
        options?: IAssignRoutineDataOptions,
    ): Promise<AssignRoutineDataResult>;
    findOne(
        idRoutine: number,
        idClient: number,
    ): Promise<IRoutineAssignmentRecord | null>;
    findByClient(
        idClient: number,
        state?: string,
    ): Promise<readonly IRoutineAssignmentRecord[]>;
    // Devuelve false si la asignación no existe
    updateState(
        idRoutine: number,
        idClient: number,
        state: string,
    ): Promise<boolean>;
}
