import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";

export interface IProgressClientRecord {
    readonly idClient: number;
    readonly name: string;
}

// Programa de entrenamiento incluido en el reporte, tenga o no sesiones.
export interface IProgressProgramRecord {
    readonly id: number;
    readonly name: string;
}

// Sesión cruda que se agrega en el reporte de progreso.
export interface IProgressSessionRecord {
    readonly idSession: number;
    readonly idClient: number;
    readonly clientName: string;
    readonly idRoutine: number;
    readonly routineName: string;
    readonly programs: readonly IProgressProgramRecord[];
    readonly date: Date;
    // Se guarda como columna TIME; el gateway la convierte a minutos.
    readonly duration: Date;
    readonly completionRate: number;
    readonly executedExercises: number;
    readonly completedExercises: number;
    readonly totalRoutineExercises: number;
}

export interface IProgressReportQuery {
    readonly clientId?: number;
    readonly programId?: number;
    readonly routineId?: number;
    readonly dateFrom?: Date;
    readonly dateTo?: Date;
}

export interface IProgressReportDataSource {
    // Respeta el alcance del actor: un entrenador solo ve clientes de sus programas.
    findClient(
        scope: SessionAccessScope,
        clientId: number,
    ): Promise<IProgressClientRecord | null>;
    // Programas que forman parte del reporte. Si hay cliente, son sus programas
    // recibidos (inscripciones); si no, los programas del alcance del actor.
    // Incluye programas sin sesiones.
    findPrograms(
        scope: SessionAccessScope,
        query: IProgressReportQuery,
    ): Promise<readonly IProgressProgramRecord[]>;
    findSessions(
        scope: SessionAccessScope,
        query: IProgressReportQuery,
    ): Promise<readonly IProgressSessionRecord[]>;
}
