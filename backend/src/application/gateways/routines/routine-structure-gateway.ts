import { IRoutineStructureData } from "../../../domain/entities/routines/routine-structure.js";

export interface IRoutineStructureGateway {
    findStructureByRoutineId(
        routineId: number,
    ): Promise<IRoutineStructureData | null>;
    saveStructure(
        routineId: number,
        structure: IRoutineStructureData,
    ): Promise<void>;
    // Deja el documento de la estructura sin bloques ni ejercicios. Se usa en
    // la baja lógica: la rutina aprobada se conserva, pero su estructura queda
    // vacía y ya no puede utilizarse.
    clearStructure(routineId: number): Promise<void>;
    // Se usa como compensación si falla la creación para no dejar documentos
    // huérfanos en MongoDB.
    deleteStructure(routineId: number): Promise<void>;
    // Identificadores de todas las estructuras guardadas. Permite comparar
    // MongoDB con las rutinas de PostgreSQL y detectar huérfanos.
    listStructureRoutineIds(): Promise<readonly number[]>;
    // Borra en lote estructuras huérfanas y devuelve cuántas se eliminaron.
    deleteStructures(routineIds: readonly number[]): Promise<number>;
}
