import type {
    INewTrainingSessionData,
    ISessionFilters,
    ISessionPage,
    ISessionWithAccess,
    ITrainingSessionGateway,
} from "../../../application/gateways/sessions/training-session-gateway.js";
import {
    minutesToUtcTimeDate,
    utcTimeDateToMinutes,
    type ITrainingSession,
} from "../../../domain/entities/sessions/training-session.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";
import type {
    ITrainingSessionDataSource,
    ITrainingSessionRecord,
} from "../../data-sources/sessions/training-session-data-source.js";

function toTrainingSession(record: ITrainingSessionRecord): ITrainingSession {
    const exercises = record.exercises.map((item) => ({
        exerciseId: item.idExercise,
        exerciseName: item.exerciseName,
        completed: item.completed,
        notes: item.notes,
    }));
    const completedExercisesCount = exercises.filter(
        (item) => item.completed,
    ).length;

    return {
        id: record.idSession,
        clientId: record.idClient,
        clientName: record.clientName,
        routineId: record.idRoutine,
        routineName: record.routineName,
        programs: record.programs,
        date: record.date,
        durationMinutes: utcTimeDateToMinutes(record.duration),
        observations: record.observations,
        exercises,
        executedExercisesCount: exercises.length,
        completedExercisesCount,
        totalRoutineExercises: record.totalRoutineExercises,
        completionRate: record.completionRate,
    };
}

/** Adaptador de gateway para sesiones de entrenamiento sobre su fuente de datos. */
export class TrainingSessionGatewayImpl implements ITrainingSessionGateway {
    constructor(private readonly dataSource: ITrainingSessionDataSource) {}

    getRoutineExerciseIds(routineId: number): Promise<readonly number[]> {
        return this.dataSource.findRoutineExerciseIds(routineId);
    }

    async create(data: INewTrainingSessionData): Promise<ITrainingSession> {
        const created = await this.dataSource.insert({
            idClient: data.clientId,
            idRoutine: data.routineId,
            date: data.date,
            duration: minutesToUtcTimeDate(data.durationMinutes),
            observations: data.observations,
            exercises: data.exercises.map((item) => ({
                idExercise: item.exerciseId,
                completed: item.completed,
                notes: item.notes,
            })),
            totalRoutineExercises: data.totalRoutineExercises,
            completionRate: data.completionRate,
        });
        return toTrainingSession(created);
    }

    async findManyByScope(
        scope: SessionAccessScope,
        filters: ISessionFilters,
    ): Promise<ISessionPage> {
        const page = await this.dataSource.findManyByScope(scope, filters);
        return {
            items: page.items.map(toTrainingSession),
            total: page.total,
        };
    }

    async findByIdWithAccess(
        actor: IUserActor,
        sessionId: number,
    ): Promise<ISessionWithAccess | null> {
        const found = await this.dataSource.findByIdWithAccess(
            actor,
            sessionId,
        );
        if (!found) return null;
        return {
            session: toTrainingSession(found.record),
            hasGenerationPermission: found.hasGenerationPermission,
            hasValidationPermission: found.hasValidationPermission,
        };
    }
}
