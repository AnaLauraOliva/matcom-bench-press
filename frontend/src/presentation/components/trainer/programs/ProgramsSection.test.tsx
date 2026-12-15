import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'

const { getMuscleGroups } = vi.hoisted(() => ({
  getMuscleGroups: vi.fn(),
}))

vi.mock('../../../../infrastructure/repositories/programs/programRepositoryFactory', () => ({
  createProgramRepository: () => ({ getMuscleGroups }),
}))

import ProgramsSection from './ProgramsSection'

const PROGRAM: TrainingProgramSummary = {
  id: 1,
  name: 'Hipertrofia inicial',
  active: true,
  objective: 'Aumentar fuerza y masa muscular',
  description: 'Programa para principiantes',
  enrolledClientsCount: 3,
  routineCount: 2,
  canGenerate: true,
  canValidate: true,
}

beforeEach(() => {
  getMuscleGroups.mockResolvedValue([
    { id: 1, name: 'Pecho' },
    { id: 2, name: 'Espalda' },
  ])
})

afterEach(() => {
  cleanup()
  getMuscleGroups.mockReset()
})

describe('ProgramsSection', () => {
  it('muestra el objetivo del programa en un modal al pulsar su botón', () => {
    render(<ProgramsSection programs={[PROGRAM]} onViewRoutines={() => {}} />)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Leer objetivo de Hipertrofia inicial',
      }),
    )

    const dialog = screen.getByRole('dialog', {
      name: 'Hipertrofia inicial',
    })
    expect(dialog).toBeVisible()
    expect(
      within(dialog).getByText('Aumentar fuerza y masa muscular'),
    ).toBeInTheDocument()
  })

  it('carga y lista los grupos musculares del programa en un modal', async () => {
    render(<ProgramsSection programs={[PROGRAM]} onViewRoutines={() => {}} />)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Ver grupos musculares de Hipertrofia inicial',
      }),
    )

    const dialog = screen.getByRole('dialog', {
      name: 'Hipertrofia inicial',
    })
    expect(getMuscleGroups).toHaveBeenCalledWith(1)

    const list = await within(dialog).findByRole('list')
    expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Pecho',
      'Espalda',
    ])
  })
})
