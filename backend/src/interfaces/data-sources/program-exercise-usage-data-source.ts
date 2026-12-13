// Un ejercicio usado en las rutinas finales de un programa, tal como lo entrega el almacenamiento
export interface IExerciseUsageRecord {
    readonly idExercise: number;
    readonly name: string;
    readonly intensity: string;
    readonly muscleGroups: readonly { readonly idGroup: number; readonly name: string }[];
    readonly routinesCount: number;
}

export interface IProgramExerciseUsageRecord {
    readonly totalFinalRoutines: number;
    readonly exercises: readonly IExerciseUsageRecord[];
}

export interface IProgramExerciseUsageDataSource {
    findByProgram(idProgram: number): Promise<IProgramExerciseUsageRecord>;
}
