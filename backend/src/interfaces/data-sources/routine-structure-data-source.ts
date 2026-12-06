export type RoutineBlockTypeRecord =
    | "calentamiento"
    | "circuito"
    | "serie"
    | "descanso";

export type IntensityRecord = "bajo" | "medio" | "alto";

export interface IRoutineBlockExerciseRecord {
    readonly id_ejercicio: number;
    readonly orden: number;
    readonly series: number | null;
    readonly repeticiones: number | null;
    readonly tiempo: number | null;
    readonly nivel_intensidad: IntensityRecord;
}

export interface IRoutineBlockRecord {
    tipo: RoutineBlockTypeRecord;
    orden: number;
    duracion: number | null;
    repeticiones: number | null;
    descanso: number | null;
    ejercicios: IRoutineBlockExerciseRecord[];
    // Bloques anidados dentro de este bloque (p. ej. varios circuitos dentro de
    // un circuito), cada uno con sus propias repeticiones y descansos.
    bloques?: IRoutineBlockRecord[];
}

export interface IRoutineStructureRecord {
    _id: number;
    version: number;
    bloques: IRoutineBlockRecord[];
}
export interface IRoutineStructureDataSource {
    findByRoutineId(routineId: number): Promise<IRoutineStructureRecord | null>;
}
