import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Exercise, MuscleGroup } from '../../../../domain/entities/Exercise'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'

const { generate: generateMock } = vi.hoisted(() => ({
  generate: vi.fn(),
}))

vi.mock('../../../../infrastructure/repositories/routines/generateRoutineFactory', () => ({
  createGenerateRoutinePort: vi.fn(() => ({
    generate: generateMock,
  })),
}))

import GenerateSection from './GenerateSection'

afterEach(() => {
  cleanup()
  generateMock.mockReset()
})

const programs: TrainingProgramSummary[] = [
  {
    id: 1,
    name: 'Hipertrofia inicial',
    active: true,
    objective: '',
    description: '',
    enrolledClientsCount: 0,
    routineCount: 0,
    canGenerate: true,
    canValidate: true,
  },
  {
    id: 2,
    name: 'Resistencia general',
    active: true,
    objective: '',
    description: '',
    enrolledClientsCount: 0,
    routineCount: 0,
    canGenerate: true,
    canValidate: true,
  },
  {
    id: 3,
    name: 'Movilidad y Bienestar',
    active: true,
    objective: '',
    description: '',
    enrolledClientsCount: 0,
    routineCount: 0,
    canGenerate: true,
    canValidate: true,
  },
]

const muscleGroups: MuscleGroup[] = [{ id: 1, name: 'Pecho' }]

const exercises: Exercise[] = [
  {
    id: 1,
    name: 'Press de banca',
    description: '',
    types: ['Fuerza'],
    intensity: 'Alto',
    muscleGroups: [muscleGroups[0]],
  },
]

function renderSection() {
  render(<GenerateSection programs={programs} exercises={exercises} muscleGroups={muscleGroups} />)
}

describe('GenerateSection', () => {
  it('muestra los programas recibidos y filtra por nombre', () => {
    renderSection()
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar programas' }))

    expect(screen.getByRole('checkbox', { name: 'Hipertrofia inicial' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Resistencia general' })).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Buscar programa'), { target: { value: 'movilidad' } })

    expect(screen.getByRole('checkbox', { name: 'Movilidad y Bienestar' })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: 'Hipertrofia inicial' })).not.toBeInTheDocument()
  })

  it('selecciona varios programas y los muestra como chips', () => {
    renderSection()
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar programas' }))

    fireEvent.click(screen.getByRole('checkbox', { name: 'Hipertrofia inicial' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Resistencia general' }))

    expect(screen.getByRole('button', { name: '2 programas seleccionados' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quitar Hipertrofia inicial' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quitar Resistencia general' })).toBeInTheDocument()
  })

  it('cierra el panel al tocar fuera y conserva la selección', () => {
    renderSection()
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar programas' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Hipertrofia inicial' }))

    fireEvent.pointerDown(document.body)

    expect(screen.queryByLabelText('Buscar programa')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '1 programa seleccionado' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quitar Hipertrofia inicial' })).toBeInTheDocument()
  })

  it('notifica a la página cuando se genera una rutina con éxito', async () => {
    const onGenerated = vi.fn()
    generateMock.mockResolvedValue({
      name: 'Rutina nueva',
      program: 'Hipertrofia inicial',
      blocks: [],
    })

    render(
      <GenerateSection
        programs={programs}
        exercises={exercises}
        muscleGroups={muscleGroups}
        onGenerated={onGenerated}
      />,
    )

    // Seleccionar un programa y un ejercicio para habilitar la generación.
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar programas' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Hipertrofia inicial' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Press de banca/ }))

    fireEvent.click(screen.getByRole('button', { name: 'Generar rutina' }))

    await waitFor(() => expect(generateMock).toHaveBeenCalled())
    expect(onGenerated).toHaveBeenCalled()
  })
})
