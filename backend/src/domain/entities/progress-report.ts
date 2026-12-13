// Datos del cliente cuyo progreso se consulta.
export interface IProgressClientInfo {
    readonly id: number;
    readonly name: string;
}

// Programa de entrenamiento al que pertenece la rutina de una sesión.
export interface IProgressProgram {
    readonly id: number;
    readonly name: string;
}

// Una sesión de entrenamiento ya ejecutada, tal como la usa el reporte.
export interface IProgressSession {
    readonly sessionId: number;
    readonly clientId: number;
    readonly clientName: string;
    readonly routineId: number;
    readonly routineName: string;
    // Una rutina puede pertenecer a más de un programa.
    readonly programs: readonly IProgressProgram[];
    readonly date: Date;
    readonly durationMinutes: number;
    readonly completionRate: number;
    readonly executedExercises: number;
    readonly completedExercises: number;
    readonly totalRoutineExercises: number;
}

// Métricas que resumen un conjunto de sesiones (todo el reporte o un grupo).
export interface IProgressMetrics {
    readonly sessions: number;
    readonly totalMinutes: number;
    readonly averageDurationMinutes: number;
    readonly averageCompletionRate: number;
    readonly completedExercises: number;
    readonly executedExercises: number;
    readonly totalRoutineExercises: number;
    readonly firstSessionDate: Date | null;
    readonly lastSessionDate: Date | null;
}

// Punto mensual para graficar la evolución del progreso.
export interface IProgressMonthPoint extends IProgressMetrics {
    readonly month: string;
}

// Desempeño agrupado por programa de entrenamiento.
export interface IProgressProgramPoint extends IProgressMetrics {
    readonly programId: number;
    readonly programName: string;
}

// Desempeño agrupado por rutina.
export interface IProgressRoutinePoint extends IProgressMetrics {
    readonly routineId: number;
    readonly routineName: string;
}

// Desempeño agrupado por cliente (útil para comparar clientes de un entrenador).
export interface IProgressClientPoint extends IProgressMetrics {
    readonly clientId: number;
    readonly clientName: string;
}

// Reporte completo de progreso.
export interface IProgressReport {
    // null cuando un entrenador consulta todos sus clientes a la vez.
    readonly client: IProgressClientInfo | null;
    readonly summary: IProgressMetrics;
    readonly byProgram: readonly IProgressProgramPoint[];
    readonly byMonth: readonly IProgressMonthPoint[];
    readonly byRoutine: readonly IProgressRoutinePoint[];
    readonly byClient: readonly IProgressClientPoint[];
    // Sesiones más recientes para la tabla del reporte.
    readonly recentSessions: readonly IProgressSession[];
}
