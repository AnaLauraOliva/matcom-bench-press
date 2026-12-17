import type {
    ISessionExerciseExecution,
    ISessionProgramInfo,
    ITrainingSession,
} from "../../../domain/entities/sessions/training-session.js";

/** Representación de salida de una sesión de entrenamiento. */
export interface ITrainingSessionResponse {
    readonly id: number;
    readonly clientId: number;
    readonly clientName: string;
    readonly routineId: number;
    readonly routineName: string;
    readonly programs: readonly ISessionProgramInfo[];
    readonly date: Date;
    readonly durationMinutes: number;
    readonly observations: string | null;
    readonly exercises: readonly ISessionExerciseExecution[];
    readonly executedExercisesCount: number;
    readonly completedExercisesCount: number;
    readonly totalRoutineExercises: number;
    readonly completionRate: number;
}

/** Mapea una entidad de sesión de entrenamiento a su DTO de salida. */
export function toTrainingSessionResponse(
    session: ITrainingSession,
): ITrainingSessionResponse {
    return {
        id: session.id,
        clientId: session.clientId,
        clientName: session.clientName,
        routineId: session.routineId,
        routineName: session.routineName,
        programs: session.programs,
        date: session.date,
        durationMinutes: session.durationMinutes,
        observations: session.observations,
        exercises: session.exercises,
        executedExercisesCount: session.executedExercisesCount,
        completedExercisesCount: session.completedExercisesCount,
        totalRoutineExercises: session.totalRoutineExercises,
        completionRate: session.completionRate,
    };
}
