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
import { sortProgressRows } from '../../utils/sortProgressRows'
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
    expect(
      sortProgressRows(rows, 'durationMinutes', 'asc').map((r) => r.durationMinutes),
    ).toEqual([45, 60])
  })
})

describe('ClientSessions', () => {
  it('permite desmarcar ejercicios y registrar la sesión ejecutada', async () => {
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

    expect(screen.getByText('Cumplimiento estimado: 100%')).toBeInTheDocument()

    const checkboxes = screen.getAllByRole('checkbox')
    fireEvent.click(checkboxes[1])
    expect(screen.getByText('Cumplimiento estimado: 50%')).toBeInTheDocument()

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

  it('filtra reportes por programa y por rutina, ordena columnas y exporta a PDF', async () => {
    const onFilterProgress = vi.fn().mockResolvedValue(undefined)
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {})

    render(
      <ClientSessions
        clientName="Light Yagami"
        routines={[ROUTINE]}
        sessions={[]}
        enrolledPrograms={PROGRAMS}
        progressReport={REPORT}
        isLoggingSession={false}
        onLogSession={vi.fn()}
        onFilterProgress={onFilterProgress}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: /Reportes de progreso/i }))

    expect(
      screen.getByText('Desempeño por nivel de intensidad'),
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por programa' }),
    )
    fireEvent.click(
      screen.getByRole('option', { name: 'Hipertrofia inicial' }),
    )
    expect(onFilterProgress).toHaveBeenCalledWith({
      programId: 1,
      routineId: undefined,
    })

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar reporte por rutina' }),
    )
    fireEvent.click(
      screen.getByRole('option', { name: 'Fuerza cuerpo completo' }),
    )
    expect(onFilterProgress).toHaveBeenCalledWith({
      programId: undefined,
      routineId: 1,
    })

    fireEvent.click(screen.getByRole('button', { name: /Finalización/i }))
    const rates = screen
      .getAllByText(/%$/)
      .filter((el) => el.tagName === 'SPAN')
      .map((el) => el.textContent)
    expect(rates).toEqual(['50%', '100%'])

    fireEvent.click(screen.getByRole('button', { name: /Exportar a PDF/i }))
    expect(printSpy).toHaveBeenCalledTimes(1)
  })

  it('envía el rango de fechas seleccionado al filtrar el reporte', () => {
    const onFilterProgress = vi.fn().mockResolvedValue(undefined)
    const props = {
      clientName: 'Light Yagami',
      routines: [ROUTINE],
      sessions: [],
      enrolledPrograms: PROGRAMS,
      progressReport: REPORT,
      isLoggingSession: false,
      onLogSession: vi.fn(),
      onFilterProgress,
    }

    const { rerender } = render(
      <ClientSessions
        {...props}
        selectedDateFrom="2026-10-01"
        selectedDateTo="2026-10-15"
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: /Reportes de progreso/i }))

    fireEvent.change(screen.getByLabelText('Fecha inicial del reporte'), {
      target: { value: '2026-10-05' },
    })
    expect(onFilterProgress).toHaveBeenLastCalledWith(
      expect.objectContaining({
        dateFrom: '2026-10-05',
        dateTo: '2026-10-15',
      }),
    )

    rerender(
      <ClientSessions
        {...props}
        selectedDateFrom="2026-10-05"
        selectedDateTo="2026-10-15"
      />,
    )
    fireEvent.change(screen.getByLabelText('Fecha final del reporte'), {
      target: { value: '2026-10-20' },
    })
    expect(onFilterProgress).toHaveBeenLastCalledWith(
      expect.objectContaining({
        dateFrom: '2026-10-05',
        dateTo: '2026-10-20',
      }),
    )
  })

  it('muestra el top de abandono RF-28 entregado por el ViewModel', () => {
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
        onFilterProgress={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: /Reportes de progreso/i }))

    expect(
      screen.getByText('Ejercicios con mayor tasa de abandono'),
    ).toBeInTheDocument()
    expect(screen.getByText('Press de banca')).toBeInTheDocument()
    expect(screen.getByText(/Tasa global: 60%/)).toBeInTheDocument()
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