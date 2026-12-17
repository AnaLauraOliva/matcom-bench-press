// Programa activo que una rutina solicitable comparte con el cliente.
export interface IRequestableRoutineProgram {
    readonly id: number;
    readonly name: string;
}

// Rutina que el cliente puede solicitar: resumen ligero con sus ejercicios y
// los programas que comparte con el cliente, sin la estructura de bloques.
export interface IRequestableRoutine {
    readonly id: number;
    readonly name: string;
    readonly exercises: readonly string[];
    readonly idCreator: number;
    readonly creatorName: string;
    // Programas activos de la rutina que comparte con el cliente.
    readonly programs: readonly IRequestableRoutineProgram[];
}
