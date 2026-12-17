// Cada programa de entrenamiento tiene id, nombre, si está activo o no, su objetivo,
// su descripción, cuántas rutinas tiene, cuántos clientes tiene inscritos y si el
// actor lo atiende.
export interface ITrainingProgram {
    readonly programId: number;
    readonly name: string;
    readonly active: boolean;
    readonly objective: string;
    readonly description: string;
    readonly routineCount: number;
    readonly enrolledClientsCount: number;
    // Verdadero solo para TRAINER y HEAD_TRAINER con permiso de generación o de
    // validación sobre el programa. ADMIN y CLIENT siempre reciben false.
    readonly attends: boolean;
}
