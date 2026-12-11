import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Exercise, MuscleGroup } from '../../../domain/entities/Exercise'
import type { TrainingProgram } from '../../../domain/entities/TrainerDashboard'

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.resetModules()
})

const programs: TrainingProgram[] = [
  { id: 1, name: 'Hipertrofia inicial', active: true, objetive: 'Fuerza', desciption: '' },
]

const muscleGroups: MuscleGroup[] = [
  { id: 1, name: 'Pecho' },
  { id: 7, name: 'Cuádriceps' },
]

const exercises: Exercise[] = [
  { id: 1, name: 'Press de banca', description: '', types: ['Fuerza'], intensity: 'Alto', muscleGroups: [muscleGroups[0]] },
  { id: 2, name: 'Caminata rápida', description: '', types: ['Cardio'], intensity: 'Bajo', muscleGroups: [muscleGroups[1]] },
  { id: 3, name: 'Estiramiento pectoral', description: '', types: ['Flexibilidad'], intensity: 'Bajo', muscleGroups: [muscleGroups[0]] },
]

describe('GenerateSection', () => {
  it('permite generar una rutina seleccionando solo programa, sin marcar ejercicios', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    const { default: GenerateSection } = await import('./GenerateSection')

    render(
      <GenerateSection
        programs={programs}
        exercises={exercises}
        muscleGroups={muscleGroups}
      />,
    )

    const generateButton = screen.getByRole('button', { name: 'Generar rutina' })
    expect(generateButton).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Hipertrofia inicial' }))
    expect(generateButton).toBeEnabled()

    // Cada ejercicio muestra su intensidad propia como etiqueta, no como selector editable.
    expect(screen.getByText('Alto')).toBeInTheDocument()

    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Rutina · Hipertrofia inicial')
    })
    expect(screen.getByRole('status')).toHaveTextContent('Calentamiento')
  })

  it('deshabilita el botón y avisa si los ejercicios seleccionados superan exerciseCount', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    const { default: GenerateSection } = await import('./GenerateSection')

    render(
      <GenerateSection
        programs={programs}
        exercises={exercises}
        muscleGroups={muscleGroups}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Hipertrofia inicial' }))
    const countInput = screen.getByLabelText(/Cantidad de ejercicios/i)
    fireEvent.change(countInput, { target: { value: '2' } })

    const checkboxes = screen.getAllByRole('checkbox')
    // Hay 2 checkboxes de grupos musculares + 3 checkboxes de ejercicios; tomamos los 3 últimos.
    for (const checkbox of checkboxes.slice(-3)) {
      fireEvent.click(checkbox)
    }

    const generateButton = screen.getByRole('button', { name: 'Generar rutina' })
    expect(generateButton).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent(/3 ejercicios obligatorios.*2/i)
  })
})
