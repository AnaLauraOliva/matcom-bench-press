import { IRoutineStructureData } from "../../domain/entities/routine-structure.js";

export interface IRoutineStructureGateway {
    findStructureByRoutineId(
        routineId: number,
    ): Promise<IRoutineStructureData | null>;
    saveStructure(
        routineId: number,
        structure: IRoutineStructureData,
    ): Promise<void>;
}
