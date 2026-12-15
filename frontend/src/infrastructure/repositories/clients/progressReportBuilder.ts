import type {
  ClientProgressReport,
  IntensityProgressMetric,
  SessionProgressRow,
  WorkoutSession,
} from '../../../domain/entities/ClientTraining'
import type { IntensityLevel } from '../../../domain/entities/Exercise'

const INTENSITY_ORDER: IntensityLevel[] = ['Bajo', 'Medio', 'Alto']

/**
 * Construye el reporte de progreso a partir de una lista de sesiones (usado por los mocks).
 * Admite filtrado opcional por nombre de programa y/o identificador de rutina.
 */
export function buildProgressReportFromSessions(
  sessions: WorkoutSession[],
  programName?: string,
  routineId?: number,
): ClientProgressReport {
  const filtered = sessions.filter((session) => {
    if (programName && session.programName !== programName) return false
    if (routineId !== undefined && session.routineId !== routineId) return false
    return true
  })

  const totalSessions = filtered.length
  const totalMinutes = filtered.reduce(
    (sum, session) => sum + session.durationMinutes,
    0,
  )
  const averageCompletionRate =
    totalSessions > 0
      ? Math.round(
          filtered.reduce((sum, session) => sum + session.completionRate, 0) /
            totalSessions,
        )
      : 0

  const byIntensity: IntensityProgressMetric[] = INTENSITY_ORDER.map(
    (level) => {
      const entries = filtered.flatMap((session) =>
        session.exerciseResults.filter((result) => result.intensity === level),
      )
      const totalExercises = entries.length
      const completedExercises = entries.filter((entry) => entry.completed).length

      return {
        intensity: level,
        totalExercises,
        completedExercises,
        completionRate:
          totalExercises > 0
            ? Math.round((completedExercises / totalExercises) * 100)
            : 0,
      }
    },
  )

  const history: SessionProgressRow[] = filtered.map((session) => ({
    sessionId: session.id,
    executedAt: session.executedAt,
    routineName: session.routineName,
    programName: session.programName,
    durationMinutes: session.durationMinutes,
    completedCount: session.exerciseResults.filter((item) => item.completed)
      .length,
    totalCount: session.exerciseResults.length,
    completionRate: session.completionRate,
  }))

  return {
    totalSessions,
    averageCompletionRate,
    totalMinutes,
    byIntensity,
    history,
  }
}
