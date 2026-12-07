// Cada programa de entrenamiento tiene id, nombre, si está activo o no, su objetivo y su descripción
export interface ITrainingProgram {
    readonly programId: number;
    readonly name: string;
    readonly active: boolean;
    readonly objetive: string;
    readonly description: string;
}