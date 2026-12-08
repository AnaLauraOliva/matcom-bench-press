// Cada programa de entrenamiento tiene id, nombre, si está activo o no, su objetivo y su descripción
export interface ITrainingProgramPermission {
    readonly canGenerate: boolean;
    readonly canValidate: boolean;
}
export interface ITrainingProgram {
    readonly programId: number;
    readonly name: string;
    readonly active: boolean;
    readonly objective: string;
    readonly description: string;
    readonly routineCount: number;
    readonly permissions: ITrainingProgramPermission;
    readonly enrolledClientsCount: number;
}