import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { ClientProgramEnrollment } from '../../../../domain/entities/ClientAssignment'
import type { RoutineAdjustmentRequest } from '../../../../domain/entities/RoutineAdjustmentRequest'
import type { RoutineSummary } from '../../../../domain/entities/Routine'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'
import CorrectionsSection from './CorrectionsSection'

const CREATOR_ID = 6

function routine(overrides: Partial<RoutineSummary> & Pick<RoutineSummary, 'id' | 'name'>): RoutineSummary {
  return {
    date: '2026-12-09T00:00:00.000Z',
    idCreator: CREATOR_ID,
    creatorName: 'Satoru Gojo',
    programNames: ['Hipertrofia inicial'],
    assignedClientsCount: 0,
    validationStatus: 'Rechazada',
    ...overrides,
  }
}

const REJECTED = routine({
  id: 3,
  name: 'Resistencia cardiovascular',
  programNames: ['Resistencia general'],
  validationObservations: 'Añade ejercicios de movilidad de cadera.',
})

const PROGRAMS: TrainingProgramSummary[] = [
  {
    id: 1,
    name: 'Hipertrofia inicial',
    active: true,
    objective: 'Hipertrofia',
    description: 'Programa de iniciación',
    enrolledClientsCount: 3,
    routineCount: 2,
    canGenerate: true,
    canValidate: false,
  },
]

const ENROLLMENTS: ClientProgramEnrollment[] = [
  {
    clientId: 15,
    clientName: 'Sofía Herrera',
    locationName: 'Sede Norte',
    programId: 1,
    programName: 'Hipertrofia inicial',
    enrollmentDate: '2026-09-20T00:00:00.000Z',
    state: 'Activo',
    routines: [{ id: 7, idCreator: CREATOR_ID, assignmentState: 'Activo' }],
  },
]

const REQUESTS: RoutineAdjustmentRequest[] = [
  {
    id: 1,
    clientId: 15,
    clientName: 'Sofía Herrera',
    routineId: 7,
    routineName: 'Empuje y tracción',
    reason: 'Me cuesta completar las últimas series de press militar.',
    state: 'Pendiente',
    date: '2026-12-10T00:00:00.000Z',
  },
]

const ASSIGNED = routine({
  id: 7,
  name: 'Empuje y tracción',
  validationStatus: 'Aprobada',
})

const props = {
  routines: [REJECTED, ASSIGNED],
  creatorId: CREATOR_ID,
  requests: REQUESTS,
  enrollments: ENROLLMENTS,
  programs: PROGRAMS,
  exercises: [],
}

afterEach(cleanup)

describe('CorrectionsSection', () => {
  it('muestra por defecto las rutinas rechazadas del entrenador', () => {
    render(<CorrectionsSection {...props} />)

    expect(screen.getByRole('tab', { name: 'Rutinas rechazadas' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByText('Resistencia cardiovascular')).toBeInTheDocument()
    expect(
      screen.queryByText('Añade ejercicios de movilidad de cadera.'),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Corregir' })).toBeEnabled()
    expect(document.getElementById('corrections-panel-adjustments')).not.toBeVisible()
  })

  it('abre las observaciones en un diálogo al pulsar el botón', () => {
    render(<CorrectionsSection {...props} />)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Leer las observaciones de Resistencia cardiovascular',
      }),
    )

    expect(
      screen.getByRole('dialog', { name: 'Resistencia cardiovascular' }),
    ).toBeVisible()
    expect(
      screen.getByText('Añade ejercicios de movilidad de cadera.'),
    ).toBeInTheDocument()
  })

  it('cambia a las solicitudes de ajuste con la pestaña', () => {
    render(<CorrectionsSection {...props} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Solicitudes de ajuste' }))

    expect(screen.getByRole('tabpanel', { name: 'Solicitudes de ajuste' })).toBeVisible()
    expect(screen.getByText('Sede Norte')).toBeInTheDocument()
    expect(screen.getByText('Hipertrofia inicial')).toBeInTheDocument()
    expect(screen.getByText('Empuje y tracción')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ajustar' })).toBeEnabled()
  })

  it('muestra el motivo de la solicitud en un diálogo', () => {
    render(<CorrectionsSection {...props} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Solicitudes de ajuste' }))
    expect(
      screen.queryByText('Me cuesta completar las últimas series de press militar.'),
    ).not.toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', { name: 'Ver el motivo de Sofía Herrera' }),
    )

    expect(screen.getByRole('dialog', { name: 'Empuje y tracción' })).toBeVisible()
    expect(
      screen.getByText('Me cuesta completar las últimas series de press militar.'),
    ).toBeInTheDocument()
  })
})
