import { IRoutineStructureGateway } from "../../../application/gateways/routines/routine-structure-gateway.js";
import type { BlockType } from "../../../domain/entities/routines/block-types.js";
import {
    IRoutineBlock,
    IRoutineBlockExercises,
    IRoutineStructureData,
} from "../../../domain/entities/routines/routine-structure.js";
import {
    IRoutineBlockExerciseRecord,
    IRoutineBlockRecord,
    IRoutineStructureDataSource,
    type RoutineBlockTypeRecord,
} from "../../data-sources/routines/routine-structure-data-source.js";

export const BLOCK_TYPE_MAP = {
    calentamiento: "Calentamiento",
    circuito: "Circuito",
    serie: "Serie",
    descanso: "Descanso",
} as const;

const BLOCK_TYPE_DOCUMENT_MAP: Readonly<Record<BlockType, RoutineBlockTypeRecord>> = {
    Calentamiento: "calentamiento",
    Circuito: "circuito",
    Serie: "serie",
    Descanso: "descanso",
};

export function toExercise(
    record: IRoutineBlockExerciseRecord,
): IRoutineBlockExercises {
    return {
        exerciseId: record.id_ejercicio,
        // El nombre y la intensidad viven en PostgreSQL; se completan después
        // de leer la estructura.
        exerciseName: null,
        order: record.orden,
        sets: record.series,
        repetitions: record.repeticiones,
        time: record.tiempo,
        intensity: "Medio",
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

export function toExerciseRecord(
    exercise: IRoutineBlockExercises,
): IRoutineBlockExerciseRecord {
    return {
        id_ejercicio: exercise.exerciseId,
        orden: exercise.order,
        series: exercise.sets,
        repeticiones: exercise.repetitions,
        tiempo: exercise.time,
    };
}

export function toBlockRecord(block: IRoutineBlock): IRoutineBlockRecord {
    return {
        tipo: BLOCK_TYPE_DOCUMENT_MAP[block.type],
        orden: block.order,
        duracion: block.duration,
        repeticiones: block.repetitions,
        descanso: block.rest,
        ejercicios: block.exercises.map(toExerciseRecord),
        ...(block.blocks.length > 0
            ? { bloques: block.blocks.map(toBlockRecord) }
            : {}),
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

    saveStructure(
        routineId: number,
        structure: IRoutineStructureData,
    ): Promise<void> {
        return this.datasource.save({
            _id: routineId,
            version: structure.version,
            bloques: structure.blocks.map(toBlockRecord),
        });
    }

    clearStructure(routineId: number): Promise<void> {
        return this.datasource.clearByRoutineId(routineId);
    }

    deleteStructure(routineId: number): Promise<void> {
        return this.datasource.deleteByRoutineId(routineId);
    }

    listStructureRoutineIds(): Promise<readonly number[]> {
        return this.datasource.findAllRoutineIds();
    }

    deleteStructures(routineIds: readonly number[]): Promise<number> {
        return this.datasource.deleteByRoutineIds(routineIds);
    }
}
