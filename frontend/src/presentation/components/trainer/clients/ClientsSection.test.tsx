import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ClientProgramEnrollment } from '../../../../domain/entities/ClientAssignment'
import type { RoutineSummary } from '../../../../domain/entities/Routine'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'

import ClientsSection from './ClientsSection'

const props = {
  assignments: [],
  enrollments: [],
  programs: [],
  routines: [],
  requests: [],
  onAssign: async () => {},
  onReject: async () => {},
  onViewProgress: () => {},
}

const PROGRAM: TrainingProgramSummary = {
  id: 1,
  name: 'Hipertrofia inicial',
  active: true,
  objective: '',
  description: '',
  enrolledClientsCount: 1,
  routineCount: 1,
  canGenerate: true,
  canValidate: true,
}

const ENROLLMENT: ClientProgramEnrollment = {
  clientId: 15,
  clientName: 'Ana Pérez',
  locationName: 'Sede Centro',
  programId: 1,
  programName: 'Hipertrofia inicial',
  enrollmentDate: '2026-09-20',
  state: 'Activo',
  routines: [{ id: 1, idCreator: 3, assignmentState: 'Activo' }],
}

const ROUTINE: RoutineSummary = {
  id: 1,
  name: 'Fuerza · Tren superior',
  date: '2026-12-09',
  idCreator: 3,
  creatorName: 'Carlos Pérez',
  programNames: ['Hipertrofia inicial'],
  assignedClientsCount: 1,
  validationStatus: 'Aprobada',
}

afterEach(cleanup)

describe('ClientsSection', () => {
  it('muestra la lista de inscritos por defecto', () => {
    render(<ClientsSection {...props} />)

    expect(screen.getByRole('tab', { name: 'Inscritos' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tabpanel', { name: 'Inscritos' })).toBeVisible()
    expect(document.getElementById('clients-panel-requests')).not.toBeVisible()
  })

  it('cambia de lista al pulsar una pestaña', () => {
    render(<ClientsSection {...props} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Solicitudes de rutina' }))

    expect(screen.getByRole('tab', { name: 'Solicitudes de rutina' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tabpanel', { name: 'Solicitudes de rutina' })).toBeVisible()
  })

  it('cambia de pestaña con las flechas y mueve el foco', () => {
    render(<ClientsSection {...props} />)

    const enrolledTab = screen.getByRole('tab', { name: 'Inscritos' })
    enrolledTab.focus()
    fireEvent.keyDown(enrolledTab, { key: 'ArrowRight' })

    const pendingTab = screen.getByRole('tab', { name: 'Inscripciones sin rutina' })
    expect(pendingTab).toHaveAttribute('aria-selected', 'true')
    expect(pendingTab).toHaveFocus()
  })

  it('consulta el progreso del cliente en la rutina de la fila', () => {
    const onViewProgress = vi.fn()

    render(
      <ClientsSection
        {...props}
        programs={[PROGRAM]}
        enrollments={[ENROLLMENT]}
        routines={[ROUTINE]}
        onViewProgress={onViewProgress}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Consultar progreso' }))

    expect(onViewProgress).toHaveBeenCalledWith(15, 1, 1)
  })

  it('deshabilita consultar progreso si la rutina asignada no está disponible', () => {
    render(
      <ClientsSection
        {...props}
        programs={[PROGRAM]}
        enrollments={[ENROLLMENT]}
        routines={[]}
      />,
    )

    expect(
      screen.getByRole('button', { name: 'Consultar progreso' }),
    ).toBeDisabled()
  })
})
