import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ClientProgram } from '../../../domain/entities/ClientProfile'
import type {
  ClientProgressReport,
  ClientRoutine,
  ExerciseAbandonmentReport,
  SessionProgressRow,
  WorkoutSession,
} from '../../../domain/entities/ClientTraining'
import { sortProgressRows } from '../common/ClientProgressCharts'
import ClientSessions from './ClientSessions'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const ROUTINE: ClientRoutine = {
  id: 1,
  name: 'Fuerza cuerpo completo',
  date: '2026-10-12',
  idCreator: 6,
  creatorName: 'Satoru Gojo',
  creatorSpecialty: 'Fuerza',
  programNames: ['Hipertrofia inicial'],
  validationStatus: 'Aprobada',
  hasStructure: true,
  assignmentState: 'Activo',
  isActive: true,
  assignmentState: 'Activo',
  blocks: [
    {
      type: 'Serie',
      order: 1,
      duration: null,
      repetitions: null,
      rest: 60,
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
        {
          exerciseId: 2,
          exerciseName: 'Plancha Abdominal',
          order: 2,
          sets: 3,
          repetitions: null,
          time: 40,
          intensity: 'Medio',
        },
      ],
      blocks: [],
    },
  ],
}

const PROGRAMS: ClientProgram[] = [
  {
    programId: 1,
    programName: 'Hipertrofia inicial',
    programObjective: 'Fuerza base',
    programActive: true,
    state: 'Activo',
    registrationDate: '2026-10-01',
  },
]

const REPORT: ClientProgressReport = {
  totalSessions: 2,
  averageCompletionRate: 75,
  totalMinutes: 105,
  byIntensity: [
    { intensity: 'Bajo', totalExercises: 0, completedExercises: 0, completionRate: 0 },
    { intensity: 'Medio', totalExercises: 2, completedExercises: 2, completionRate: 100 },
    { intensity: 'Alto', totalExercises: 2, completedExercises: 1, completionRate: 50 },
  ],
  history: [
    {
      sessionId: 1,
      executedAt: '2026-10-15',
      routineName: 'Fuerza cuerpo completo',
      programName: 'Hipertrofia inicial',
      durationMinutes: 60,
      completedCount: 1,
      totalCount: 2,
      completionRate: 50,
    },
    {
      sessionId: 2,
      executedAt: '2026-10-18',
      routineName: 'Fuerza cuerpo completo',
      programName: 'Hipertrofia inicial',
      durationMinutes: 45,
      completedCount: 2,
      totalCount: 2,
      completionRate: 100,
    },
  ],
}

const ABANDONMENT_REPORT: ExerciseAbandonmentReport = {
  generatedAt: '2026-12-14',
  period: { months: 1, cutoffDate: '2026-11-14' },
  summary: {
    exercisesAnalyzed: 1,
    assignments: 2,
    abandonedAssignments: 1,
    abandonmentRate: 50,
  },
  exercises: [
    {
      rank: 1,
      exerciseId: 2,
      name: 'Sentadilla',
      creator: { id: 6, name: 'Satoru Gojo' },
      programs: [{ id: 1, name: 'Hipertrofia inicial' }],
      assignedClients: 2,
      abandonedClients: 1,
      abandonmentRate: 50,
    },
  ],
}

describe('sortProgressRows', () => {
  it('ordena por cualquier columna en dirección ascendente y descendente', () => {
    const rows: SessionProgressRow[] = REPORT.history

    expect(
      sortProgressRows(rows, 'completionRate', 'asc').map((r) => r.sessionId),
    ).toEqual([1, 2])
    expect(
      sortProgressRows(rows, 'completionRate', 'desc').map((r) => r.sessionId),
    ).toEqual([2, 1])
  })
})

describe('ClientSessions', () => {
  it('permite ingresar notas por ejercicio y registrar sesión', async () => {
    const onLogSession = vi.fn().mockResolvedValue({
      id: 99,
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      programName: 'Hipertrofia inicial',
      executedAt: '2026-12-13',
      durationMinutes: 45,
      completionRate: 50,
      exerciseResults: [],
    } satisfies WorkoutSession)

    render(
      <ClientSessions
        clientName="Light Yagami"
        routines={[ROUTINE]}
        sessions={[]}
        enrolledPrograms={PROGRAMS}
        progressReport={REPORT}
        isLoggingSession={false}
        onLogSession={onLogSession}
        onFilterProgress={vi.fn()}
      />,
    )

    // Escribir nota opcional para el primer ejercicio
    const noteInputs = screen.getAllByPlaceholderText(/Nota opcional/i)
    fireEvent.change(noteInputs[0], { target: { value: 'Buen peso' } })

    // Desmarcar segundo ejercicio
    const checkboxes = screen.getAllByRole('checkbox')
    fireEvent.click(checkboxes[1])

    fireEvent.click(screen.getByRole('button', { name: /Guardar sesión/i }))

    await waitFor(() => {
      expect(onLogSession).toHaveBeenCalledWith({
        routineId: 1,
        durationMinutes: 45,
        overallNotes: '',
        exerciseResults: [
          {
            exerciseId: 1,
            exerciseName: 'Press de banca',
            intensity: 'Alto',
            completed: true,
            notes: 'Buen peso',
          },
          {
            exerciseId: 2,
            exerciseName: 'Plancha Abdominal',
            intensity: 'Medio',
            completed: false,
          },
        ],
      })
    })
  })

  it('muestra top de abandono (RF-28) y filtra por rango de fechas en reportes', async () => {
    const onFilterProgress = vi.fn().mockResolvedValue(undefined)

    render(
      <ClientSessions
        clientName="Light Yagami"
        routines={[ROUTINE]}
        sessions={[]}
        enrolledPrograms={PROGRAMS}
        progressReport={REPORT}
        abandonmentReport={ABANDONMENT_REPORT}
        isLoggingSession={false}
        onLogSession={vi.fn()}
        onFilterProgress={onFilterProgress}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: /Reportes de progreso/i }))

    // Verifica sección RF-28
    expect(
      screen.getByText(/Ejercicios con mayor tasa de abandono/i),
    ).toBeInTheDocument()
    expect(screen.getByText('Sentadilla')).toBeInTheDocument()

    // Cambiar fecha desde
    fireEvent.change(screen.getByLabelText('Fecha inicial del reporte'), {
      target: { value: '2026-10-01' },
    })

    expect(onFilterProgress).toHaveBeenCalledWith({
      programId: undefined,
      routineId: undefined,
      dateFrom: '2026-10-01',
      dateTo: undefined,
    })
  })

  it('impide registrar sesión si no hay rutinas activas pero permite filtrar rutinas históricas en reportes', () => {
    const inactiveRoutine: ClientRoutine = {
      ...ROUTINE,
      id: 4,
      name: 'Rutina histórica',
      assignmentState: 'Completado',
      isActive: false,
    }

    render(
      <ClientSessions
        clientName="Light Yagami"
        routines={[inactiveRoutine]}
        sessions={[]}
        enrolledPrograms={PROGRAMS}
        progressReport={REPORT}
        isLoggingSession={false}
        onLogSession={vi.fn()}
        onFilterProgress={vi.fn()}
      />,
    )

    expect(
      screen.getByText(/No tienes rutinas en estado Activo para registrar sesiones/i),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: /Reportes de progreso/i }))
    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por rutina' }),
    )
    expect(
      screen.getByRole('option', { name: 'Rutina histórica' }),
    ).toBeInTheDocument()
  })
})