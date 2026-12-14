import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ClientProfile } from '../../../domain/entities/ClientProfile'
import type {
  ClientProgressReport,
  ClientRoutine,
  WorkoutSession,
} from '../../../domain/entities/ClientTraining'
import ClientOverview from './ClientOverview'

afterEach(() => {
  cleanup()
})

const PROFILE: ClientProfile = {
  idUser: 9,
  name: 'Light Yagami',
  email: 'light@gym.test',
  phone: '55501019',
  age: 23,
  gender: 'MASCULINO',
  location: { idLocation: 1, name: 'Sede Centro' },
  active: true,
  registerDate: '2026-10-01',
  enrolledPrograms: [
    {
      programId: 1,
      programName: 'Hipertrofia inicial',
      programObjective: 'Fuerza base',
      programActive: true,
      state: 'Activo',
      registrationDate: '2026-10-01',
    },
  ],
}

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
      ],
      blocks: [],
    },
  ],
}

const SESSIONS: WorkoutSession[] = [
  {
    id: 1,
    routineId: 1,
    routineName: 'Rutina Lenta',
    programName: 'Hipertrofia inicial',
    executedAt: '2026-10-18',
    durationMinutes: 90,
    completionRate: 100,
    exerciseResults: [],
  },
  {
    id: 2,
    routineId: 1,
    routineName: 'Rutina Corta',
    programName: 'Hipertrofia inicial',
    executedAt: '2026-10-15',
    durationMinutes: 40,
    completionRate: 75,
    exerciseResults: [],
  },
]

const REPORT: ClientProgressReport = {
  totalSessions: 2,
  averageCompletionRate: 88,
  totalMinutes: 130,
  byIntensity: [],
  history: [],
}

describe('ClientOverview', () => {
  it('muestra indicadores, rutina activa y navega desde accesos rápidos', () => {
    const onNavigate = vi.fn()

    render(
      <ClientOverview
        profile={PROFILE}
        activeRoutine={ROUTINE}
        sessions={SESSIONS}
        progressReport={REPORT}
        pendingAdjustmentsCount={1}
        onNavigate={onNavigate}
      />,
    )

    expect(screen.getByText('88%')).toBeInTheDocument()
    expect(screen.getByText('130 min')).toBeInTheDocument()
    expect(screen.getByText('Fuerza cuerpo completo')).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', { name: /Consultar banco de ejercicios/i }),
    )
    expect(onNavigate).toHaveBeenCalledWith('exercises')

    fireEvent.click(
      screen.getByRole('button', { name: /Consultar rutina/i }),
    )
    expect(onNavigate).toHaveBeenCalledWith('routines')
  })

  it('ordena las columnas de sesiones recientes', () => {
    render(
      <ClientOverview
        profile={PROFILE}
        activeRoutine={ROUTINE}
        sessions={SESSIONS}
        progressReport={REPORT}
        pendingAdjustmentsCount={0}
        onNavigate={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Duración/i }))
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows[0]).toHaveTextContent('40 min')
    expect(rows[1]).toHaveTextContent('90 min')
  })
})