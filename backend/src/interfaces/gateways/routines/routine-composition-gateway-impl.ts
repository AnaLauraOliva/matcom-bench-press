import type { IRoutineCompositionGateway } from "../../../application/gateways/routines/routine-composition-gateway.js";
import type { IRoutineComposition } from "../../../domain/entities/routines/routine-comparison.js";
import type { IRoutineCompositionDataSource } from "../../data-sources/routines/routine-composition-data-source.js";

export class RoutineCompositionGatewayImpl implements IRoutineCompositionGateway {
    constructor(private readonly dataSource: IRoutineCompositionDataSource) {}

    async findByRoutineIds(
        routineIds: readonly number[],
    ): Promise<readonly IRoutineComposition[]> {
        const records = await this.dataSource.findByRoutineIds(routineIds);
        return records.map((record) => ({
            routineId: record.idRoutine,
            exerciseIds: record.exerciseIds,
            programs: record.programs.map((program) => ({
                id: program.idProgram,
                name: program.name,
                muscleGroupIds: program.muscleGroupIds,
            })),
        }));
    }
}
