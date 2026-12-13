import type {
    IProgressClientInfo,
    IProgressClientPoint,
    IProgressMetrics,
    IProgressMonthPoint,
    IProgressProgram,
    IProgressProgramPoint,
    IProgressReport,
    IProgressRoutinePoint,
    IProgressSession,
} from "../entities/progress-report.js";

function round2(value: number): number {
    return Math.round(value * 100) / 100;
}

function newestFirst(a: IProgressSession, b: IProgressSession): number {
    return (
        b.date.getTime() - a.date.getTime() || b.sessionId - a.sessionId
    );
}

function oldestFirst(a: IProgressSession, b: IProgressSession): number {
    return (
        a.date.getTime() - b.date.getTime() || a.sessionId - b.sessionId
    );
}

// Calcula las métricas comunes de cualquier conjunto de sesiones.
export function buildProgressMetrics(
    sessions: readonly IProgressSession[],
): IProgressMetrics {
    if (sessions.length === 0) {
        return {
            sessions: 0,
            totalMinutes: 0,
            averageDurationMinutes: 0,
            averageCompletionRate: 0,
            completedExercises: 0,
            executedExercises: 0,
            totalRoutineExercises: 0,
            firstSessionDate: null,
            lastSessionDate: null,
        };
    }

    const ordered = [...sessions].sort(oldestFirst);
    let totalMinutes = 0;
    let completionRateSum = 0;
    let completedExercises = 0;
    let executedExercises = 0;
    let totalRoutineExercises = 0;

    for (const session of ordered) {
        totalMinutes += session.durationMinutes;
        completionRateSum += session.completionRate;
        completedExercises += session.completedExercises;
        executedExercises += session.executedExercises;
        totalRoutineExercises += session.totalRoutineExercises;
    }

    const first = ordered[0]!;
    const last = ordered[ordered.length - 1]!;
    return {
        sessions: ordered.length,
        totalMinutes,
        averageDurationMinutes: round2(totalMinutes / ordered.length),
        averageCompletionRate: round2(
            completionRateSum / ordered.length,
        ),
        completedExercises,
        executedExercises,
        totalRoutineExercises,
        firstSessionDate: first.date,
        lastSessionDate: last.date,
    };
}

function buildMonthPoints(
    sessions: readonly IProgressSession[],
): IProgressMonthPoint[] {
    const byMonth = new Map<string, IProgressSession[]>();
    for (const session of sessions) {
        const month = session.date.toISOString().slice(0, 7);
        const bucket = byMonth.get(month) ?? [];
        bucket.push(session);
        byMonth.set(month, bucket);
    }

    return [...byMonth.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, bucket]) => ({
            month,
            ...buildProgressMetrics(bucket),
        }));
}

function buildProgramPoints(
    sessions: readonly IProgressSession[],
    receivedPrograms: readonly IProgressProgram[],
    programId?: number,
): IProgressProgramPoint[] {
    const byProgram = new Map<
        number,
        { readonly programName: string; readonly sessions: IProgressSession[] }
    >();

    // Se parte de los programas recibidos para que aparezcan aunque no tengan
    // sesiones registradas.
    for (const program of receivedPrograms) {
        if (programId !== undefined && program.id !== programId) continue;
        byProgram.set(program.id, {
            programName: program.name,
            sessions: [],
        });
    }

    for (const session of sessions) {
        const seen = new Set<number>();
        for (const program of session.programs) {
            // Si se filtró por un programa, no se muestran los demás programas
            // a los que también pertenece la rutina de la sesión.
            if (programId !== undefined && program.id !== programId) continue;
            // Solo se atribuye progreso a programas que forman parte del
            // conjunto permitido/recibido para este reporte. Así un entrenador
            // no ve programas donde no tiene permiso, aunque la rutina
            // pertenezca a ellos.
            const bucket = byProgram.get(program.id);
            if (bucket === undefined) continue;
            // Evita duplicar una sesión si la relación viniera repetida.
            if (seen.has(program.id)) continue;
            seen.add(program.id);
            bucket.sessions.push(session);
        }
    }

    return [...byProgram.entries()]
        .map(([programIdValue, bucket]) => ({
            programId: programIdValue,
            programName: bucket.programName,
            ...buildProgressMetrics(bucket.sessions),
        }))
        .sort((a, b) => {
            const lastA = a.lastSessionDate?.getTime() ?? 0;
            const lastB = b.lastSessionDate?.getTime() ?? 0;
            return lastB - lastA || a.programName.localeCompare(b.programName);
        });
}

function buildRoutinePoints(
    sessions: readonly IProgressSession[],
): IProgressRoutinePoint[] {
    const byRoutine = new Map<
        number,
        { readonly routineName: string; readonly sessions: IProgressSession[] }
    >();
    for (const session of sessions) {
        const bucket = byRoutine.get(session.routineId) ?? {
            routineName: session.routineName,
            sessions: [],
        };
        bucket.sessions.push(session);
        byRoutine.set(session.routineId, bucket);
    }

    return [...byRoutine.entries()]
        .map(([routineId, bucket]) => ({
            routineId,
            routineName: bucket.routineName,
            ...buildProgressMetrics(bucket.sessions),
        }))
        .sort((a, b) => {
            const lastA = a.lastSessionDate?.getTime() ?? 0;
            const lastB = b.lastSessionDate?.getTime() ?? 0;
            return lastB - lastA || a.routineName.localeCompare(b.routineName);
        });
}

function buildClientPoints(
    sessions: readonly IProgressSession[],
): IProgressClientPoint[] {
    const byClient = new Map<
        number,
        { readonly clientName: string; readonly sessions: IProgressSession[] }
    >();
    for (const session of sessions) {
        const bucket = byClient.get(session.clientId) ?? {
            clientName: session.clientName,
            sessions: [],
        };
        bucket.sessions.push(session);
        byClient.set(session.clientId, bucket);
    }

    return [...byClient.entries()]
        .map(([clientId, bucket]) => ({
            clientId,
            clientName: bucket.clientName,
            ...buildProgressMetrics(bucket.sessions),
        }))
        .sort((a, b) => a.clientName.localeCompare(b.clientName));
}

// Agrega las sesiones en el reporte que consume el frontend.
export function buildProgressReport(
    sessions: readonly IProgressSession[],
    client: IProgressClientInfo | null,
    recentLimit: number,
    receivedPrograms: readonly IProgressProgram[] = [],
    programId?: number,
): IProgressReport {
    return {
        client,
        summary: buildProgressMetrics(sessions),
        byProgram: buildProgramPoints(
            sessions,
            receivedPrograms,
            programId,
        ),
        byMonth: buildMonthPoints(sessions),
        byRoutine: buildRoutinePoints(sessions),
        byClient: buildClientPoints(sessions),
        recentSessions: [...sessions]
            .sort(newestFirst)
            .slice(0, recentLimit),
    };
}
