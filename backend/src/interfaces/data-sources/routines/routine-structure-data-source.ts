export type RoutineBlockTypeRecord =
    | "calentamiento"
    | "circuito"
    | "serie"
    | "descanso";

export interface IRoutineBlockExerciseRecord {
    readonly id_ejercicio: number;
    readonly orden: number;
    readonly series: number | null;
    readonly repeticiones: number | null;
    readonly tiempo: number | null;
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
    save(record: IRoutineStructureRecord): Promise<void>;
    clearByRoutineId(routineId: number): Promise<void>;
    deleteByRoutineId(routineId: number): Promise<void>;
    // Identificadores de todos los documentos almacenados. Se usa para
    // detectar estructuras huérfanas comparándolos con las rutinas de PostgreSQL.
    findAllRoutineIds(): Promise<number[]>;
    // Borra en lote varias estructuras y devuelve cuántas se eliminaron.
    deleteByRoutineIds(routineIds: readonly number[]): Promise<number>;
}
