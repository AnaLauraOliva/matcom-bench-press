export interface IRoutineAssignmentDataSource {
    exists(idRoutine: number, idClient: number): Promise<boolean>;
    // Devuelve false si ya existía la asignación (clave única repetida)
    insert(idRoutine: number, idClient: number): Promise<boolean>;
}
