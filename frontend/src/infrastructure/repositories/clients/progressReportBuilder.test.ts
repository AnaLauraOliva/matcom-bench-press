import { describe, expect, it } from 'vitest'

import type { WorkoutSession } from '../../../domain/entities/ClientTraining'
import { buildProgressReportFromSessions } from './progressReportBuilder'

describe('progressReportBuilder', () => {
  it('construye métricas por intensidad y filtra por programa y por rutina', () => {
    const sessions: WorkoutSession[] = [
      {
        id: 1,
        routineId: 1,
        routineName: 'Rutina A',
        programName: 'Hipertrofia inicial',
        executedAt: '2026-10-19',
        durationMinutes: 60,
        completionRate: 50,
        exerciseResults: [
          { exerciseId: 1, exerciseName: 'Press', intensity: 'Alto', completed: true },
          { exerciseId: 2, exerciseName: 'Sentadilla', intensity: 'Alto', completed: false },
        ],
      },
      {
        id: 2,
        routineId: 2,
        routineName: 'Rutina B',
        programName: 'Resistencia general',
        executedAt: '2026-10-18',
        durationMinutes: 40,
        completionRate: 100,
        exerciseResults: [
          { exerciseId: 3, exerciseName: 'Caminata', intensity: 'Bajo', completed: true },
        ],
      },
    ]

    const general = buildProgressReportFromSessions(sessions)
    expect(general.totalSessions).toBe(2)
    expect(general.totalMinutes).toBe(100)
    expect(general.averageCompletionRate).toBe(75)
    expect(general.byIntensity).toEqual([
      { intensity: 'Bajo', totalExercises: 1, completedExercises: 1, completionRate: 100 },
      { intensity: 'Medio', totalExercises: 0, completedExercises: 0, completionRate: 0 },
      { intensity: 'Alto', totalExercises: 2, completedExercises: 1, completionRate: 50 },
    ])

    const byProgram = buildProgressReportFromSessions(sessions, 'Resistencia general')
    expect(byProgram.totalSessions).toBe(1)
    expect(byProgram.averageCompletionRate).toBe(100)

    const byRoutine = buildProgressReportFromSessions(sessions, undefined, 1)
    expect(byRoutine.totalSessions).toBe(1)
    expect(byRoutine.averageCompletionRate).toBe(50)
  })
})
