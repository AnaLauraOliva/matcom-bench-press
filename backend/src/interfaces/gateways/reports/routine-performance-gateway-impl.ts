import type {
    IRoutineAccessCheck,
    IRoutinePerformanceGateway,
} from "../../../application/gateways/reports/routine-performance-gateway.js";
import type {
    IRoutinePerformanceFilters,
    IRoutinePerformanceRoutine,
    IRoutinePerformanceSession,
} from "../../../domain/entities/reports/routine-performance.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";
import type { IRoutinePerformanceDataSource } from "../../data-sources/reports/routine-performance-data-source.js";

/** Implementación del gateway del reporte de desempeño por rutina e intensidad. */
export class RoutinePerformanceGatewayImpl implements IRoutinePerformanceGateway {
    constructor(private readonly dataSource: IRoutinePerformanceDataSource) {}

    programExists(programId: number): Promise<boolean> {
        return this.dataSource.programExists(programId);
    }

    hasProgramAccess(scope: SessionAccessScope, programId: number): Promise<boolean> {
        return this.dataSource.hasProgramAccess(scope, programId);
    }

    checkRoutineAccess(
        actor: IUserActor,
        routineId: number,
    ): Promise<IRoutineAccessCheck> {
        return this.dataSource.checkRoutineAccess(actor, routineId);
    }

    clientExistsInScope(scope: SessionAccessScope, clientId: number): Promise<boolean> {
        return this.dataSource.clientExistsInScope(scope, clientId);
    }

    async findRoutines(
        scope: SessionAccessScope,
        filters: IRoutinePerformanceFilters,
    ): Promise<readonly IRoutinePerformanceRoutine[]> {
        const records = await this.dataSource.findRoutines(scope, filters);
        return records.map((record) => ({
            id: record.idRoutine,
            name: record.name,
            programs: record.programs.map((program) => ({
                id: program.idProgram,
                name: program.name,
            })),
            exercises: record.exercises.map((exercise) => ({
                id: exercise.idExercise,
                name: exercise.name,
                intensity: exercise.intensity,
            })),
        }));
    }

    async findSessions(
        scope: SessionAccessScope,
        routineIds: readonly number[],
        filters: IRoutinePerformanceFilters,
    ): Promise<readonly IRoutinePerformanceSession[]> {
        const records = await this.dataSource.findSessions(scope, routineIds, filters);
        return records.map((record) => ({
            sessionId: record.idSession,
            routineId: record.idRoutine,
            clientId: record.idClient,
            clientName: record.clientName,
            exercises: record.exercises.map((exercise) => ({
                exerciseId: exercise.idExercise,
                exerciseName: exercise.exerciseName,
                intensity: exercise.intensity,
                completed: exercise.completed,
            })),
        }));
    }
}
