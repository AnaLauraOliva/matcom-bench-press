// Una rutina tal como la entrega el almacenamiento: sus ejercicios y sus programas
export interface IRoutineCompositionRecord {
    readonly idRoutine: number;
    readonly exerciseIds: readonly number[];
    readonly programs: readonly {
        readonly idProgram: number;
        readonly name: string;
        readonly muscleGroupIds: readonly number[];
    }[];
}

export interface IRoutineCompositionDataSource {
    findByRoutineIds(
        idRoutines: readonly number[],
    ): Promise<readonly IRoutineCompositionRecord[]>;
}
