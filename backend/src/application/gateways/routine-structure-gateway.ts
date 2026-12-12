import { IRoutineStructureData } from "../../domain/entities/routine-structure.js";

export interface IRoutineStructureGateway {
    findStructureByRoutineId(
        routineId: number,
    ): Promise<IRoutineStructureData | null>;
    saveStructure(
        routineId: number,
        structure: IRoutineStructureData,
    ): Promise<void>;
    // Se usa como compensación si falla la creación para no dejar documentos
    // huérfanos en MongoDB.
    deleteStructure(routineId: number): Promise<void>;
}
