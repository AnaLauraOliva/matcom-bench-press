import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AdminUser } from '../../../domain/entities/AdminUser'
import type { ProgramEnrollmentRequest } from '../../../domain/entities/ClientProfile'
import type { TrainingProgramSummary } from '../../../domain/entities/TrainingProgram'

const mocks = vi.hoisted(() => ({
  getPrograms: vi.fn(),
  getMuscleGroupsForProgram: vi.fn(),
  createProgram: vi.fn(),
  updateProgram: vi.fn(),
  setTrainerPermissions: vi.fn(),
  enrollClient: vi.fn(),
  getEnrollmentRequests: vi.fn(),
  rejectEnrollmentRequest: vi.fn(),
  getUsers: vi.fn(),
  getMuscleGroups: vi.fn(),
}))

vi.mock('../../../infrastructure/repositories/programs/programRepositoryFactory', () => ({
  createProgramRepository: () => ({
    getAll: mocks.getPrograms,
    getMuscleGroups: mocks.getMuscleGroupsForProgram,
    createProgram: mocks.createProgram,
    updateProgram: mocks.updateProgram,
    setTrainerPermissions: mocks.setTrainerPermissions,
    enrollClient: mocks.enrollClient,
    getEnrollmentRequests: mocks.getEnrollmentRequests,
    rejectEnrollmentRequest: mocks.rejectEnrollmentRequest,
  }),
}))

vi.mock('../../../infrastructure/repositories/admin/adminUserRepositoryFactory', () => ({
  createAdminUserRepository: () => ({ getAll: mocks.getUsers }),
}))

vi.mock('../../../infrastructure/repositories/exercises/exerciseRepositoryFactory', () => ({
  createExerciseRepository: () => ({ getMuscleGroups: mocks.getMuscleGroups }),
}))

import AdminProgramsSection from './AdminProgramsSection'

const PROGRAMS: TrainingProgramSummary[] = [
  {
    id: 1,
    name: 'Hipertrofia inicial',
    active: true,
    objective: 'Ganar masa muscular',
    description: 'Ciclo de fuerza con progresión gradual.',
    enrolledClientsCount: 12,
    routineCount: 3,
    canGenerate: false,
    canValidate: false,
    muscleGroups: [{ id: 1, name: 'Pecho' }],
  },
  {
    id: 2,
    name: 'Resistencia general',
    active: true,
    objective: 'Mejorar resistencia',
    description: 'Ciclo aeróbico y de tonificación.',
    enrolledClientsCount: 7,
    routineCount: 2,
    canGenerate: false,
    canValidate: false,
    muscleGroups: [{ id: 7, name: 'Cuádriceps' }],
  },
]

const USERS: AdminUser[] = [
  {
    idUser: 2,
    name: 'Ana Pérez',
    email: 'ana@gym.test',
    phone: '5550002',
    role: 'CLIENT',
    active: true,
    registerDate: '2026-10-02',
  },
  {
    idUser: 3,
    name: 'Carlos Pérez',
    email: 'carlos@gym.test',
    phone: '5550003',
    role: 'TRAINER',
    active: true,
    registerDate: '2026-09-14',
  },
  {
    idUser: 4,
    name: 'María González',
    email: 'maria@gym.test',
    phone: '5550004',
    role: 'HEAD_TRAINER',
    active: true,
    registerDate: '2026-08-20',
  },
]

const REQUESTS: ProgramEnrollmentRequest[] = [
  {
    id: 9,
    clientId: 2,
    clientName: 'Ana Pérez',
    programId: 1,
    programName: 'Hipertrofia inicial',
    date: '2026-12-10',
    type: 'ASIGNAR',
  },
]

function rowFor(tableName: string, text: string): HTMLElement {
  const table = screen.getByRole('table', { name: tableName })
  const cell = within(table).getByText(text)
  const row = cell.closest('tr')
  if (!row) throw new Error(`No se encontró la fila de ${text}`)
  return row
}

function programRow(name: string): HTMLElement {
  return rowFor('Programas registrados', name)
}

function requestRow(clientName: string): HTMLElement {
  return rowFor('Solicitudes pendientes de inscripción', clientName)
}

describe('AdminProgramsSection', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset()

    mocks.getPrograms.mockResolvedValue(PROGRAMS.map((program) => ({ ...program })))
    mocks.getMuscleGroupsForProgram.mockResolvedValue([{ id: 1, name: 'Pecho' }])
    mocks.getEnrollmentRequests.mockResolvedValue(REQUESTS.map((request) => ({ ...request })))
    mocks.getUsers.mockResolvedValue(USERS.map((user) => ({ ...user })))
    mocks.getMuscleGroups.mockResolvedValue([
      { id: 1, name: 'Pecho' },
      { id: 7, name: 'Cuádriceps' },
    ])
    mocks.createProgram.mockResolvedValue({ ...PROGRAMS[0], id: 3, name: 'Fuerza total' })
    mocks.updateProgram.mockResolvedValue({ ...PROGRAMS[0], active: false })
    mocks.setTrainerPermissions.mockResolvedValue(undefined)
    mocks.enrollClient.mockResolvedValue(undefined)
    mocks.rejectEnrollmentRequest.mockResolvedValue(undefined)
  })

  afterEach(cleanup)

  it('lista programas y solicitudes pendientes', async () => {
    render(<AdminProgramsSection />)

    expect(await screen.findByText('Resistencia general')).toBeInTheDocument()
    expect(programRow('Hipertrofia inicial')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Solicitudes pendientes' }))

    expect(screen.getByText('Solicitudes pendientes de inscripción')).toBeInTheDocument()
    expect(within(requestRow('Ana Pérez')).getByText('Inscripción')).toBeInTheDocument()
  })

  it('crea un programa desde el modal con los grupos musculares elegidos', async () => {
    render(<AdminProgramsSection />)
    await screen.findByText('Resistencia general')

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo programa' }))
    const dialog = screen.getByRole('dialog')

    fireEvent.change(within(dialog).getByLabelText(/Nombre del programa/), {
      target: { value: 'Fuerza total' },
    })
    fireEvent.change(within(dialog).getByLabelText(/^Objetivo$/), {
      target: { value: 'Aumentar fuerza' },
    })
    fireEvent.change(within(dialog).getByLabelText(/Descripción/), {
      target: { value: 'Ciclo de fuerza completa.' },
    })
    fireEvent.click(within(dialog).getByLabelText('Pecho'))

    fireEvent.click(within(dialog).getByRole('button', { name: 'Crear programa' }))

    await waitFor(() =>
      expect(mocks.createProgram).toHaveBeenCalledWith({
        name: 'Fuerza total',
        objective: 'Aumentar fuerza',
        description: 'Ciclo de fuerza completa.',
        muscleGroupIds: [1],
      }),
    )
    expect(await screen.findByRole('cell', { name: 'Fuerza total' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Programa «Fuerza total» creado correctamente.',
    )
  })

  it('edita un programa existente y actualiza su estado', async () => {
    render(<AdminProgramsSection />)
    await screen.findByText('Resistencia general')

    fireEvent.click(within(programRow('Hipertrofia inicial')).getByRole('button', { name: 'Editar' }))
    const dialog = await screen.findByRole('dialog')

    fireEvent.click(within(dialog).getByLabelText('Programa activo'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() =>
      expect(mocks.updateProgram).toHaveBeenCalledWith(1, {
        name: 'Hipertrofia inicial',
        objective: 'Ganar masa muscular',
        description: 'Ciclo de fuerza con progresión gradual.',
        active: false,
        muscleGroupIds: [1],
      }),
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'Programa «Hipertrofia inicial» actualizado correctamente.',
    )
  })

  it('asigna permisos a un entrenador desde el modal', async () => {
    render(<AdminProgramsSection />)
    await screen.findByText('Resistencia general')

    fireEvent.click(within(programRow('Hipertrofia inicial')).getByRole('button', { name: 'Permisos' }))
    const dialog = screen.getByRole('dialog')

    fireEvent.click(within(dialog).getByRole('button', { name: 'Entrenador del programa' }))
    fireEvent.click(within(dialog).getByRole('option', { name: 'Carlos Pérez' }))
    fireEvent.click(within(dialog).getByLabelText(/Puede generar rutinas/))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar permisos' }))

    await waitFor(() =>
      expect(mocks.setTrainerPermissions).toHaveBeenCalledWith({
        programId: 1,
        trainerId: 3,
        canGenerate: true,
        canValidate: false,
      }),
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'Permisos de Carlos Pérez actualizados correctamente.',
    )
  })

  it('inscribe directamente a un cliente con el estado elegido', async () => {
    render(<AdminProgramsSection />)
    await screen.findByText('Resistencia general')

    fireEvent.click(within(programRow('Hipertrofia inicial')).getByRole('button', { name: 'Inscribir' }))
    const dialog = screen.getByRole('dialog')

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cliente a inscribir' }))
    fireEvent.click(within(dialog).getByRole('option', { name: 'Ana Pérez' }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Estado de la inscripción' }))
    fireEvent.click(within(dialog).getByRole('option', { name: 'Completado' }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Inscribir cliente' }))

    await waitFor(() =>
      expect(mocks.enrollClient).toHaveBeenCalledWith({
        programId: 1,
        clientId: 2,
        state: 'Completado',
      }),
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'Inscripción de Ana Pérez registrada correctamente.',
    )
  })

  it('aprueba una solicitud de inscripción', async () => {
    render(<AdminProgramsSection />)
    await screen.findByText('Resistencia general')

    fireEvent.click(screen.getByRole('tab', { name: 'Solicitudes pendientes' }))
    fireEvent.click(within(requestRow('Ana Pérez')).getByRole('button', { name: 'Aprobar' }))

    await waitFor(() =>
      expect(mocks.enrollClient).toHaveBeenCalledWith({
        programId: 1,
        clientId: 2,
      }),
    )
    expect(await screen.findByText('No hay solicitudes pendientes.')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Solicitud de Ana Pérez aprobada correctamente.',
    )
  })

  it('rechaza una solicitud de inscripción', async () => {
    render(<AdminProgramsSection />)
    await screen.findByText('Resistencia general')

    fireEvent.click(screen.getByRole('tab', { name: 'Solicitudes pendientes' }))
    fireEvent.click(within(requestRow('Ana Pérez')).getByRole('button', { name: 'Rechazar' }))

    await waitFor(() => expect(mocks.rejectEnrollmentRequest).toHaveBeenCalledWith(9))
    expect(await screen.findByText('No hay solicitudes pendientes.')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Solicitud de Ana Pérez rechazada correctamente.',
    )
  })
})
