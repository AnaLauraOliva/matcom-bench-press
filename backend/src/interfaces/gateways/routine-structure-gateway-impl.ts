import { IRoutineStructureGateway } from "../../application/gateways/routine-structure-gateway.js";
import {
    IRoutineBlock,
    IRoutineBlockExercises,
    IRoutineStructureData,
} from "../../domain/entities/routine-structure.js";
import {
    IRoutineBlockExerciseRecord,
    IRoutineBlockRecord,
    IRoutineStructureDataSource,
} from "../data-sources/routine-structure-data-source.js";

export const BLOCK_TYPE_MAP = {
    calentamiento: "Calentamiento",
    circuito: "Circuito",
    serie: "Serie",
    descanso: "Descanso",
} as const;

export const INTENSITY_LEVEL_MAP = {
    bajo: "Bajo",
    medio: "Medio",
    alto: "Alto",
} as const;

export function toExercise(
    record: IRoutineBlockExerciseRecord,
): IRoutineBlockExercises {
    return {
        exerciseId: record.id_ejercicio,
        // El nombre vive en PostgreSQL; se completa después de leer la estructura.
        exerciseName: null,
        order: record.orden,
        sets: record.series,
        repetitions: record.repeticiones,
        time: record.tiempo,
        intensity: INTENSITY_LEVEL_MAP[record.nivel_intensidad],
    };
}

export function toBlock(record: IRoutineBlockRecord): IRoutineBlock {
    return {
        type: BLOCK_TYPE_MAP[record.tipo],
        order: record.orden,
        duration: record.duracion,
        repetitions: record.repeticiones,
        rest: record.descanso,
        // Mappea si es posible y devuelve [] si falla
        exercises: (record.ejercicios ?? []).map(toExercise),
        blocks: (record.bloques ?? []).map(toBlock),
    };
}

export class RoutineStructureGatewayImpl implements IRoutineStructureGateway {
    constructor(private readonly datasource: IRoutineStructureDataSource) {}
    async findStructureByRoutineId(
        routineId: number,
    ): Promise<IRoutineStructureData | null> {
        const record = await this.datasource.findByRoutineId(routineId);
        return record
            ? { version: record.version, blocks: record.bloques.map(toBlock) }
            : null;
    }
}
