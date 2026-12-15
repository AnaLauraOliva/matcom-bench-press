import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type {
  RoutineStructure,
  RoutineSummary,
} from '../../../domain/entities/Routine'

const { getAll, getStructure, deleteRoutine } = vi.hoisted(() => ({
  getAll: vi.fn(),
  getStructure: vi.fn(),
  deleteRoutine: vi.fn(),
}))

vi.mock('../../../infrastructure/repositories/routines/routineRepositoryFactory', () => ({
  createRoutineRepository: () => ({
    getAll,
    getStructure,
    delete: deleteRoutine,
  }),
}))

import DuplicateRoutinesSection from './DuplicateRoutinesSection'

const STRUCTURE: RoutineStructure = {
  hasStructure: true,
  blocks: [
    {
      type: 'Serie',
      order: 1,
      duration: null,
      repetitions: null,
      rest: null,
      exercises: [
        {
          exerciseId: 5,
          exerciseName: 'Press banca',
          order: 1,
          sets: 3,
          repetitions: 10,
          time: null,
          intensity: 'Medio',
        },
      ],
      blocks: [],
    },
  ],
}

function routine(id: number, name: string): RoutineSummary {
  return {
    id,
    name,
    date: '2026-12-01',
    idCreator: 3,
    creatorName: id === 1 ? 'Carlos Pérez' : 'Ana Rodríguez',
    programNames: ['Hipertrofia'],
    assignedClientsCount: 0,
    validationStatus: 'Aprobada',
  }
}

describe('DuplicateRoutinesSection', () => {
  beforeEach(() => {
    getAll.mockReset().mockResolvedValue([
      routine(1, 'Fuerza total'),
      routine(2, 'Fuerza total'),
      routine(3, 'Movilidad'),
    ])
    getStructure.mockReset().mockResolvedValue(STRUCTURE)
    deleteRoutine.mockReset().mockResolvedValue(undefined)
  })

  afterEach(cleanup)

  it('muestra solo los grupos con rutinas repetidas', async () => {
    render(<DuplicateRoutinesSection />)

    expect(await screen.findByText('Fuerza total')).toBeInTheDocument()
    expect(screen.getByText('2 duplicadas')).toBeInTheDocument()
    expect(screen.getByText('Carlos Pérez')).toBeInTheDocument()
    expect(screen.getByText('Ana Rodríguez')).toBeInTheDocument()
    expect(screen.queryByText('Movilidad')).not.toBeInTheDocument()
  })

  it('elimina una copia y oculta el grupo cuando queda una sola rutina', async () => {
    render(<DuplicateRoutinesSection />)

    const card = (await screen.findByText('Fuerza total')).closest('section')
    if (!card) throw new Error('No se encontró la tarjeta del grupo')

    fireEvent.click(
      within(card).getAllByRole('button', { name: 'Eliminar' })[0],
    )
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(deleteRoutine).toHaveBeenCalledWith(1))
    expect(
      await screen.findByText('No hay rutinas duplicadas.'),
    ).toBeInTheDocument()
  })

  it('muestra el error del backend sin cerrar el diálogo', async () => {
    deleteRoutine.mockRejectedValue(
      new Error('La rutina tiene asignaciones activas.'),
    )
    render(<DuplicateRoutinesSection />)

    const card = (await screen.findByText('Fuerza total')).closest('section')
    if (!card) throw new Error('No se encontró la tarjeta del grupo')

    fireEvent.click(
      within(card).getAllByRole('button', { name: 'Eliminar' })[0],
    )
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(
      await screen.findByText('La rutina tiene asignaciones activas.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('informa cuando no hay duplicados', async () => {
    getAll.mockResolvedValue([])
    render(<DuplicateRoutinesSection />)

    expect(
      await screen.findByText('No hay rutinas duplicadas.'),
    ).toBeInTheDocument()
  })
})
