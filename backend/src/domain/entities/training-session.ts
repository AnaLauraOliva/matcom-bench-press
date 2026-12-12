export const MIN_SESSION_DURATION_MINUTES = 1;
export const MAX_SESSION_DURATION_MINUTES = 1439;
export const MAX_SESSION_OBSERVATIONS_LENGTH = 1000;
export const MAX_SESSION_EXERCISE_NOTES_LENGTH = 500;
export const MAX_SESSION_EXERCISES = 200;

/** Programa asociado a una rutina dentro de una sesión registrada. */
export interface ISessionProgramInfo {
    readonly id: number;
    readonly name: string;
}

/** Resultado y notas de un ejercicio ejecutado dentro de una sesión. */
export interface ISessionExerciseExecution {
    readonly exerciseId: number;
    readonly exerciseName: string;
    readonly completed: boolean;
    readonly notes: string | null;
}

/** Sesión de entrenamiento registrada para una rutina asignada a un cliente. */
export interface ITrainingSession {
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

/** Normaliza texto opcional recortando espacios y convirtiendo cadenas vacías en null. */
export function normalizeOptionalText(value?: string | null): string | null {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
}

/** Devuelve la fecha actual truncada al inicio del día en UTC (compatible con DATE). */
export function todayUtcDate(referenceNow: Date = new Date()): Date {
    return new Date(
        Date.UTC(
            referenceNow.getUTCFullYear(),
            referenceNow.getUTCMonth(),
            referenceNow.getUTCDate(),
        ),
    );
}

/** Convierte minutos enteros (1..1439) a un Date UTC en 1970-01-01 para columnas TIME. */
export function minutesToUtcTimeDate(durationMinutes: number): Date {
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    return new Date(Date.UTC(1970, 0, 1, hours, minutes, 0));
}

/** Convierte un valor TIME de PostgreSQL a minutos enteros. */
export function utcTimeDateToMinutes(time: Date): number {
    return (
        time.getUTCHours() * 60 +
        time.getUTCMinutes() +
        Math.round(time.getUTCSeconds() / 60)
    );
}

/**
 * Calcula la tasa de finalización (0..100) como el porcentaje de ejercicios
 * completados respecto al total de ejercicios de la rutina.
 */
export function calculateCompletionRate(
    completedCount: number,
    totalRoutineExercises: number,
): number {
    if (totalRoutineExercises <= 0) return 0;
    const clamped = Math.max(0, Math.min(completedCount, totalRoutineExercises));
    return Math.round((clamped / totalRoutineExercises) * 10000) / 100;
}
