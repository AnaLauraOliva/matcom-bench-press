import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type {
  ClientProgram,
  GymProgram,
  ProgramEnrollmentRequest,
} from '../../../domain/entities/ClientProfile'
import ClientProgramsSection from './ClientProgramsSection'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const GYM_PROGRAMS: GymProgram[] = [
  {
    programId: 1,
    name: 'Hipertrofia inicial',
    objective: 'Aumentar fuerza base',
    description: 'Programa de fuerza progresiva para principiantes.',
    active: true,
    routineCount: 2,
    enrolledClientsCount: 10,
  },
  {
    programId: 3,
    name: 'Movilidad y Bienestar',
    objective: 'Mejorar flexibilidad y postura',
    description: 'Sesiones suaves de estiramiento y movilidad articular.',
    active: true,
    routineCount: 1,
    enrolledClientsCount: 5,
  },
]

const ENROLLED: ClientProgram[] = [
  {
    programId: 1,
    programName: 'Hipertrofia inicial',
    programObjective: 'Aumentar fuerza base',
    programActive: true,
    state: 'Activo',
    registrationDate: '2026-10-01',
  },
]

const PENDING_REQUESTS: ProgramEnrollmentRequest[] = [
  {
    id: 101,
    clientId: 9,
    clientName: 'Light Yagami',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    date: '2026-12-10',
    type: 'ASIGNAR',
  },
]

describe('ClientProgramsSection', () => {
  it('filtra entre todos, mis inscritos y no inscritos, y busca por texto', () => {
    render(
      <ClientProgramsSection
        gymPrograms={GYM_PROGRAMS}
        enrolledPrograms={ENROLLED}
        enrollmentRequests={[]}
        isSubmittingRequest={false}
        onRequestProgramChange={vi.fn()}
        onCancelEnrollmentRequest={vi.fn()}
      />,
    )

    expect(screen.getByText('2 programas encontrados')).toBeInTheDocument()

    // Solo inscritos
    fireEvent.click(screen.getByRole('button', { name: 'Mis inscritos' }))
    expect(screen.getByText('Hipertrofia inicial')).toBeInTheDocument()
    expect(screen.queryByText('Movilidad y Bienestar')).not.toBeInTheDocument()

    // Solo no inscritos
    fireEvent.click(screen.getByRole('button', { name: 'No inscritos' }))
    expect(screen.getByText('Movilidad y Bienestar')).toBeInTheDocument()
    expect(screen.queryByText('Hipertrofia inicial')).not.toBeInTheDocument()

    // Búsqueda por texto
    fireEvent.click(screen.getByRole('button', { name: 'Todos' }))
    fireEvent.change(
      screen.getByLabelText('Buscar programas de entrenamiento'),
      { target: { value: 'flexibilidad' } },
    )
    expect(screen.getByText('Movilidad y Bienestar')).toBeInTheDocument()
    expect(screen.queryByText('Hipertrofia inicial')).not.toBeInTheDocument()
  })

  it('permite solicitar baja en un programa activo', async () => {
    const onRequestChange = vi.fn().mockResolvedValue({
      id: 102,
      clientId: 9,
      clientName: 'Light',
      programId: 1,
      programName: 'Hipertrofia inicial',
      date: '2026-12-14',
      type: 'DESASIGNAR',
    } satisfies ProgramEnrollmentRequest)

    render(
      <ClientProgramsSection
        gymPrograms={GYM_PROGRAMS}
        enrolledPrograms={ENROLLED}
        enrollmentRequests={[]}
        isSubmittingRequest={false}
        onRequestProgramChange={onRequestChange}
        onCancelEnrollmentRequest={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Solicitar baja/i }))

    await waitFor(() => {
      expect(onRequestChange).toHaveBeenCalledWith(1, 'drop')
    })
  })

  it('permite cancelar una solicitud pendiente con confirmación', async () => {
    const onCancel = vi.fn().mockResolvedValue(undefined)

    render(
      <ClientProgramsSection
        gymPrograms={GYM_PROGRAMS}
        enrolledPrograms={ENROLLED}
        enrollmentRequests={PENDING_REQUESTS}
        isSubmittingRequest={false}
        onRequestProgramChange={vi.fn()}
        onCancelEnrollmentRequest={onCancel}
      />,
    )

    // Pulsar cancelar sobre la solicitud pendiente
    const cancelButtons = screen.getAllByRole('button', { name: /Cancelar/i })
    fireEvent.click(cancelButtons[0])

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Sí, cancelar solicitud/i }))

    await waitFor(() => {
      expect(onCancel).toHaveBeenCalledWith(101)
    })
  })
})