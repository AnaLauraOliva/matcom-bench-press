import { afterEach, describe, expect, it, vi } from 'vitest'

import { HttpClientRepository } from './HttpClientRepository'
import { MockClientRepository } from './MockClientRepository'
import { createClientRepository } from './clientRepositoryFactory'
import {
  mapAdjustmentRequest,
  mapAvailableProgramRoutine,
  mapClientProfile,
  mapClientProgressReport,
  mapClientRoutine,
  mapEnrollmentRequest,
  mapExerciseAbandonmentReport,
  mapGymProgram,
  mapRoutineAssignmentRequest,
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

  it('deriva isActive y assignmentState directamente de la respuesta del backend', () => {
    const inactive = mapClientRoutine(
      {
        id: 4,
        name: 'Fuerza avanzada — bloque A',
        date: '2026-09-01T00:00:00.000Z',
        idCreator: 12,
        creatorName: 'Marta Sánchez',
        creatorSpecialty: 'Rehabilitación y movilidad',
        programNames: ['Fuerza avanzada'],
        assignedClientsCount: 3,
        assignmentState: 'Inactivo',
        active: false,
        validation: { status: 'Aprobada' },
      },
      null,
    )

    expect(inactive.isActive).toBe(false)
    expect(inactive.assignmentState).toBe('Inactivo')
    expect(inactive.creatorSpecialty).toBe('Rehabilitación y movilidad')

    const active = mapClientRoutine(
      {
        id: 9,
        name: 'Fuerza avanzada — ajuste rodilla',
        date: '2026-10-17T00:00:00.000Z',
        idCreator: 12,
        creatorName: 'Marta Sánchez',
        programNames: ['Fuerza avanzada'],
        assignedClientsCount: 1,
        assignmentState: 'Activo',
        validation: { status: 'Aprobada' },
      },
      null,
    )

    expect(active.isActive).toBe(true)
    expect(active.assignmentState).toBe('Activo')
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

  it('mapea sesiones reales de /api/sessions resolviendo intensidad cuando existe', () => {
    const mapped = mapTrainingSession(
      {
        id: 3,
        clientId: 9,
        clientName: 'Light Yagami',
        routineId: 1,
        routineName: 'Fuerza cuerpo completo',
        programs: [
          { id: 1, name: 'Hipertrofia inicial' },
          { id: 2, name: 'Resistencia general' },
        ],
        date: '2026-10-19T00:00:00.000Z',
        durationMinutes: 80,
        observations: 'Sesión completa',
        exercises: [
          {
            exerciseId: 1,
            exerciseName: 'Press de banca',
            completed: true,
            notes: 'Bien',
          },
          {
            exerciseId: 4,
            exerciseName: 'Curl de bíceps',
            completed: false,
            notes: null,
          },
        ],
        executedExercisesCount: 2,
        completedExercisesCount: 1,
        totalRoutineExercises: 5,
        completionRate: 20,
      },
      new Map([[1, 'Alto']]),
    )

    expect(mapped).toEqual({
      id: 3,
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      programName: 'Hipertrofia inicial, Resistencia general',
      executedAt: '2026-10-19',
      durationMinutes: 80,
      completionRate: 20,
      overallNotes: 'Sesión completa',
      exerciseResults: [
        {
          exerciseId: 1,
          exerciseName: 'Press de banca',
          intensity: 'Alto',
          completed: true,
          notes: 'Bien',
        },
        {
          exerciseId: 4,
          exerciseName: 'Curl de bíceps',
          intensity: 'Medio',
          completed: false,
          notes: undefined,
        },
      ],
    })
  })

  it('combina /api/report/progress, /api/report/routine-performance y /api/sessions', () => {
    const report = mapClientProgressReport(
      {
        client: { id: 9, name: 'Light Yagami' },
        summary: {
          sessions: 2,
          totalMinutes: 150,
          averageDurationMinutes: 75,
          averageCompletionRate: 79.6,
          completedExercises: 8,
          executedExercises: 9,
          totalRoutineExercises: 10,
          firstSessionDate: '2026-10-15T00:00:00.000Z',
          lastSessionDate: '2026-10-19T00:00:00.000Z',
        },
        byProgram: [
          {
            programId: 1,
            programName: 'Hipertrofia inicial',
            sessions: 2,
            totalMinutes: 150,
            averageDurationMinutes: 75,
            averageCompletionRate: 79.6,
            completedExercises: 8,
            executedExercises: 9,
            totalRoutineExercises: 10,
            firstSessionDate: '2026-10-15T00:00:00.000Z',
            lastSessionDate: '2026-10-19T00:00:00.000Z',
          },
        ],
        recentSessions: [
          {
            id: 3,
            clientId: 9,
            clientName: 'Light Yagami',
            routineId: 1,
            routineName: 'Fuerza cuerpo completo',
            date: '2026-10-19T00:00:00.000Z',
            durationMinutes: 80,
            completionRate: 100,
            executedExercises: 5,
            completedExercises: 5,
            totalRoutineExercises: 5,
          },
        ],
      },
      {
        summary: {
          totalRoutines: 1,
          totalSessions: 2,
          totalClients: 1,
          averageCompletionRate: 80,
          byIntensity: [
            {
              intensity: 'BAJA',
              level: 1,
              plannedExecutions: 2,
              completedExecutions: 2,
              completionRate: 100,
            },
            {
              intensity: 'MEDIA',
              level: 2,
              plannedExecutions: 0,
              completedExecutions: 0,
              completionRate: null,
            },
            {
              intensity: 'ALTA',
              level: 3,
              plannedExecutions: 4,
              completedExecutions: 3,
              completionRate: 75,
            },
          ],
        },
      },
      [
        {
          id: 3,
          clientId: 9,
          clientName: 'Light Yagami',
          routineId: 1,
          routineName: 'Fuerza cuerpo completo',
          programs: [
            { id: 1, name: 'Hipertrofia inicial' },
            { id: 99, name: 'Programa no inscrito' },
          ],
          date: '2026-10-19T00:00:00.000Z',
          durationMinutes: 80,
          observations: null,
          exercises: [],
          executedExercisesCount: 5,
          completedExercisesCount: 5,
          totalRoutineExercises: 5,
          completionRate: 100,
        },
      ],
    )

    expect(report).toEqual({
      totalSessions: 2,
      averageCompletionRate: 80,
      totalMinutes: 150,
      byIntensity: [
        {
          intensity: 'Bajo',
          totalExercises: 2,
          completedExercises: 2,
          completionRate: 100,
        },
        {
          intensity: 'Medio',
          totalExercises: 0,
          completedExercises: 0,
          completionRate: 0,
        },
        {
          intensity: 'Alto',
          totalExercises: 4,
          completedExercises: 3,
          completionRate: 75,
        },
      ],
      history: [
        {
          sessionId: 3,
          executedAt: '2026-10-19',
          routineName: 'Fuerza cuerpo completo',
          programName: 'Hipertrofia inicial',
          durationMinutes: 80,
          completedCount: 5,
          totalCount: 5,
          completionRate: 100,
        },
      ],
    })
  })

  it('mapea el reporte RF-28 al subconjunto mostrado al cliente', () => {
    expect(
      mapExerciseAbandonmentReport({
        generatedAt: '2026-12-15T10:00:00.000Z',
        period: { months: 1, cutoffDate: '2026-11-15T00:00:00.000Z' },
        summary: {
          exercisesAnalyzed: 2,
          assignments: 5,
          abandonedAssignments: 3,
          abandonmentRate: 60,
        },
        exercises: [
          {
            rank: 1,
            exerciseId: 1,
            name: 'Press de banca',
            creator: { id: 6, name: 'Satoru Gojo' },
            programs: [{ id: 1, name: 'Hipertrofia inicial' }],
            assignedClients: 5,
            abandonedClients: 3,
            abandonmentRate: 60,
          },
        ],
      }),
    ).toEqual({
      period: { cutoffDate: '2026-11-15' },
      summary: { abandonmentRate: 60 },
      exercises: [
        {
          rank: 1,
          exerciseId: 1,
          name: 'Press de banca',
          creator: { name: 'Satoru Gojo' },
          programs: [{ name: 'Hipertrofia inicial' }],
          assignedClients: 5,
          abandonedClients: 3,
          abandonmentRate: 60,
        },
      ],
    })
  })
})

describe('mapGymProgram y mapEnrollmentRequest', () => {
  it('conserva los datos del catálogo y normaliza la fecha de la solicitud', () => {
    expect(
      mapGymProgram({
        programId: 3,
        name: 'Movilidad',
        active: true,
        objective: 'Mejorar postura',
        description: 'Estiramiento',
        routineCount: 1,
        enrolledClientsCount: 4,
        attends: false,
      }),
    ).toEqual({
      programId: 3,
      name: 'Movilidad',
      objective: 'Mejorar postura',
      description: 'Estiramiento',
      active: true,
      routineCount: 1,
      enrolledClientsCount: 4,
    })

    expect(
      mapEnrollmentRequest({
        id: 7,
        clientId: 9,
        clientName: 'Light Yagami',
        programId: 3,
        programName: 'Movilidad',
        date: '2026-10-15T00:00:00.000Z',
        type: 'REASIGNAR',
      }),
    ).toEqual({
      id: 7,
      clientId: 9,
      clientName: 'Light Yagami',
      programId: 3,
      programName: 'Movilidad',
      date: '2026-10-15',
      type: 'REASIGNAR',
    })
  })

  it('mapea rutinas disponibles y solicitudes de asignación', () => {
    expect(
      mapAvailableProgramRoutine(
        {
          id: 5,
          name: 'Fuerza avanzada',
          date: '2026-10-16T00:00:00.000Z',
          idCreator: 6,
          creatorName: 'Satoru Gojo',
          assignedClientsCount: 0,
          validation: { status: 'Aprobada' },
          programNames: ['Hipertrofia inicial'],
        },
        1,
        'Hipertrofia inicial',
      ),
    ).toEqual({
      id: 5,
      name: 'Fuerza avanzada',
      programId: 1,
      programName: 'Hipertrofia inicial',
    })

    expect(
      mapRoutineAssignmentRequest({
        id: 55,
        clientId: 9,
        clientName: 'Light Yagami',
        routineId: 5,
        routineName: 'Fuerza avanzada',
        date: '2026-10-16T00:00:00.000Z',
        type: 'ASIGNAR',
      }),
    ).toEqual({
      id: 55,
      clientId: 9,
      clientName: 'Light Yagami',
      routineId: 5,
      routineName: 'Fuerza avanzada',
      date: '2026-10-16',
      type: 'ASIGNAR',
    })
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