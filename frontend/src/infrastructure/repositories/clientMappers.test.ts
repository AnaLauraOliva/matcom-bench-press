import { afterEach, describe, expect, it, vi } from 'vitest'

import type { WorkoutSession } from '../../domain/entities/ClientTraining'
import { HttpClientRepository } from './HttpClientRepository'
import { MockClientRepository } from './MockClientRepository'
import { createClientRepository } from './clientRepositoryFactory'
import {
  buildProgressReportFromSessions,
  mapAdjustmentRequest,
  mapBackendProgressReport,
  mapClientProfile,
  mapClientRoutine,
  mapTrainerOption,
  mapTrainingSession,
} from './clientMappers'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('clientMappers', () => {
  it('combina el detalle de usuario con sus programas inscritos', () => {
    const profile = mapClientProfile(
      {
        idUser: 9,
        name: 'Light Yagami',
        email: 'light@gym.test',
        phone: '55501019',
        active: true,
        registerDate: '2026-10-01T00:00:00.000Z',
        role: 'CLIENT',
        age: 23,
        gender: 'MASCULINO',
        location: { idLocation: 1, name: 'Sede Centro' },
      },
      [
        {
          programId: 1,
          programName: 'Hipertrofia inicial',
          programObjective: 'Aumentar fuerza',
          programActive: true,
          state: 'Activo',
          registrationDate: '2026-10-02T00:00:00.000Z',
        },
      ],
    )

    expect(profile.registerDate).toBe('2026-10-01')
    expect(profile.enrolledPrograms).toEqual([
      {
        programId: 1,
        programName: 'Hipertrofia inicial',
        programObjective: 'Aumentar fuerza',
        programActive: true,
        state: 'Activo',
        registrationDate: '2026-10-02',
      },
    ])
  })

  it('mapea una rutina con bloques anidados y tolera detalle nulo', () => {
    const summary = {
      id: 1,
      name: 'Fuerza cuerpo completo',
      date: '2026-10-12T00:00:00.000Z',
      idCreator: 6,
      creatorName: 'Satoru Gojo',
      programNames: ['Hipertrofia inicial'],
      assignedClientsCount: 1,
      validation: { status: 'Aprobada' as const },
    }

    const withBlocks = mapClientRoutine(
      summary,
      {
        ...summary,
        hasStructure: true,
        structureVersion: 1,
        blocks: [
          {
            type: 'Circuito',
            order: 1,
            duration: null,
            repetitions: 3,
            rest: 1,
            exercises: [],
            blocks: [
              {
                type: 'Serie',
                order: 1,
                duration: null,
                repetitions: null,
                rest: 2,
                exercises: [
                  {
                    exerciseId: 1,
                    exerciseName: 'Press de banca',
                    order: 1,
                    sets: 4,
                    repetitions: 8,
                    time: null,
                    intensity: 'Alto',
                  },
                ],
                blocks: [],
              },
            ],
          },
        ],
      },
      'Fuerza e hipertrofia',
      true,
    )

    expect(withBlocks.hasStructure).toBe(true)
    expect(withBlocks.blocks[0]?.blocks[0]?.exercises[0]?.exerciseName).toBe(
      'Press de banca',
    )

    const withoutDetail = mapClientRoutine(summary, null, 'Fuerza', false)
    expect(withoutDetail.hasStructure).toBe(false)
    expect(withoutDetail.blocks).toEqual([])
  })

  it('mapea entrenadores elegibles y solicitudes de ajuste', () => {
    expect(
      mapTrainerOption({
        trainerId: 6,
        name: 'Satoru Gojo',
        specialty: 'Fuerza',
        isHeadTrainer: true,
      }),
    ).toEqual({
      trainerId: 6,
      name: 'Satoru Gojo',
      specialty: 'Fuerza',
      isHeadTrainer: true,
    })

    const mappedRequest = mapAdjustmentRequest({
      id: 2,
      clientId: 9,
      clientName: 'Light Yagami',
      trainerId: 7,
      trainerName: 'Anthony Stark',
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      reason: 'Ajustar carga',
      result: '1->4',
      state: 'Aplicado',
      date: '2026-12-11T00:00:00.000Z',
      resolvedAt: '2026-12-12T00:00:00.000Z',
    })

    expect(mappedRequest.date).toBe('2026-12-11')
    expect(mappedRequest.resolvedAt).toBe('2026-12-12')
    expect(mappedRequest.result).toBe('1->4')
  })

  it('mapea sesiones y reportes reales del backend', () => {
    const session = mapTrainingSession({
      id: 15,
      clientId: 9,
      clientName: 'Light Yagami',
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      programs: [{ id: 1, name: 'Hipertrofia inicial' }],
      date: '2026-12-14T00:00:00.000Z',
      durationMinutes: 75,
      observations: 'Buena técnica',
      exercises: [
        {
          exerciseId: 1,
          exerciseName: 'Press de banca',
          completed: true,
          notes: null,
        },
      ],
      executedExercisesCount: 1,
      completedExercisesCount: 1,
      totalRoutineExercises: 2,
      completionRate: 50,
    })

    expect(session.executedAt).toBe('2026-12-14')
    expect(session.programName).toBe('Hipertrofia inicial')
    expect(session.completionRate).toBe(50)

    const report = mapBackendProgressReport(
      {
        summary: {
          sessions: 3,
          totalMinutes: 195,
          averageCompletionRate: 83.33,
        },
        recentSessions: [
          {
            id: 15,
            routineId: 1,
            routineName: 'Fuerza cuerpo completo',
            date: '2026-12-14T00:00:00.000Z',
            durationMinutes: 75,
            completedExercises: 4,
            totalRoutineExercises: 5,
            completionRate: 80,
          },
        ],
      },
      {
        summary: {
          byIntensity: [
            {
              intensity: 'BAJA',
              plannedExecutions: 3,
              completedExecutions: 3,
              completionRate: 100,
            },
            {
              intensity: 'MEDIA',
              plannedExecutions: 0,
              completedExecutions: 0,
              completionRate: null,
            },
            {
              intensity: 'ALTA',
              plannedExecutions: 6,
              completedExecutions: 4,
              completionRate: 66.67,
            },
          ],
        },
      },
      new Map([[1, 'Hipertrofia inicial']]),
    )

    expect(report.totalSessions).toBe(3)
    expect(report.averageCompletionRate).toBe(83)
    expect(report.byIntensity).toEqual([
      { intensity: 'Bajo', totalExercises: 3, completedExercises: 3, completionRate: 100 },
      { intensity: 'Medio', totalExercises: 0, completedExercises: 0, completionRate: 0 },
      { intensity: 'Alto', totalExercises: 6, completedExercises: 4, completionRate: 67 },
    ])
    expect(report.history[0]?.programName).toBe('Hipertrofia inicial')
  })

  it('construye métricas en memoria y filtra por programa y por rutina', () => {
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

    const byProgram = buildProgressReportFromSessions(sessions, 'Resistencia general')
    expect(byProgram.totalSessions).toBe(1)
    expect(byProgram.averageCompletionRate).toBe(100)

    const byRoutine = buildProgressReportFromSessions(sessions, undefined, 1)
    expect(byRoutine.totalSessions).toBe(1)
    expect(byRoutine.averageCompletionRate).toBe(50)
  })
})

describe('createClientRepository factory', () => {
  it('selecciona MockClientRepository solo cuando VITE_USE_MOCK es true', () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    expect(createClientRepository()).toBeInstanceOf(MockClientRepository)

    vi.stubEnv('VITE_USE_MOCK', 'false')
    expect(createClientRepository()).toBeInstanceOf(HttpClientRepository)

    vi.stubEnv('VITE_USE_MOCK', '')
    expect(createClientRepository()).toBeInstanceOf(HttpClientRepository)
  })
})