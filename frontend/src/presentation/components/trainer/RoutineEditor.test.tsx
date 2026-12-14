import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Exercise } from '../../../domain/entities/Exercise'
import type { TrainingProgramSummary } from '../../../domain/entities/TrainingProgram'

const { create: createMock, update: updateMock } = vi.hoisted(() => ({
  create: vi.fn().mockResolvedValue(99),
  update: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('../../../infrastructure/repositories/routineRepositoryFactory', () => ({
  createRoutineRepository: vi.fn(() => ({
    createManualRoutine: createMock,
    updateManualRoutine: updateMock,
    getAll: vi.fn().mockResolvedValue([]),
    getStructure: vi.fn().mockResolvedValue({ blocks: [], hasStructure: false }),
  })),
}))

import RoutineEditor from './RoutineEditor'

// jsdom no implementa `showModal`/`close` de `<dialog>`; el atributo `open`
// deja el contenido visible y accesible para Testing Library.
const showModalSpy = vi
  .spyOn(HTMLDialogElement.prototype, 'showModal')
  .mockImplementation(function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  })
const closeSpy = vi
  .spyOn(HTMLDialogElement.prototype, 'close')
  .mockImplementation(function (this: HTMLDialogElement) {
    this.removeAttribute('open')
  })

afterEach(() => {
  cleanup()
  createMock.mockClear()
  updateMock.mockClear()
  showModalSpy.mockClear()
  closeSpy.mockClear()
})

const programs: TrainingProgramSummary[] = [
  { id: 1, name: 'Hipertrofia inicial', active: true, objective: '', description: '', enrolledClientsCount: 0, routineCount: 0, canGenerate: true, canValidate: true },
  { id: 2, name: 'Resistencia general', active: true, objective: '', description: '', enrolledClientsCount: 0, routineCount: 0, canGenerate: true, canValidate: true },
]

const exercises: Exercise[] = [
  { id: 1, name: 'Press de banca', description: '', types: ['Fuerza'], intensity: 'Alto', muscleGroups: [{ id: 1, name: 'Pecho' }] },
  { id: 2, name: 'Curl de bíceps', description: '', types: ['Fuerza'], intensity: 'Medio', muscleGroups: [] },
]

async function renderEditor(props: Partial<Parameters<typeof RoutineEditor>[0]> = {}) {
  render(
    <RoutineEditor
      open={true}
      mode="adjust"
      exercises={exercises}
      programs={programs}
      onClose={vi.fn()}
      onSave={vi.fn()}
      {...props}
    />,
  )
  // El mock de showModal marca el atributo `open`, así que si el editor no
  // abre por sí solo, la espera falla.
  await waitFor(() =>
    expect(document.querySelector('dialog')?.hasAttribute('open')).toBe(true),
  )
}

describe('RoutineEditor', () => {
  it('abre el diálogo y aplica las validaciones mínimas antes de guardar', async () => {
    await renderEditor()

    await waitFor(() => screen.getByLabelText(/Nombre de la rutina/i))

    // Sin nombre: guardar debe fallar con validación.
    fireEvent.click(screen.getByRole('button', { name: 'Crear rutina ajustada' }))
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('El nombre de la rutina es obligatorio.'),
    )
    expect(createMock).not.toHaveBeenCalled()

    // Con nombre pero sin programa asociado.
    fireEvent.change(screen.getByLabelText(/Nombre de la rutina/i), {
      target: { value: 'Rutina de fuerza' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crear rutina ajustada' }))
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('La rutina no tiene programas asociados.'),
    )
    expect(createMock).not.toHaveBeenCalled()
  })

  it('no reabre el diálogo cuando el padre se vuelve a renderizar', async () => {
    const props = {
      open: true,
      mode: 'adjust' as const,
      exercises,
      programs,
      onClose: vi.fn(),
      onSave: vi.fn(),
      routine: {
        id: 1,
        name: 'Rutina de fuerza',
        programNames: ['Hipertrofia inicial'],
      },
    }

    const { rerender } = render(<RoutineEditor {...props} />)
    await waitFor(() =>
      expect(document.querySelector('dialog')?.hasAttribute('open')).toBe(true),
    )

    // Un objeto `routine` nuevo simula el re-render que provoca abrir otro modal.
    rerender(<RoutineEditor {...props} routine={{ ...props.routine }} />)

    expect(showModalSpy).toHaveBeenCalledTimes(1)
  })

  it('crea una rutina nueva en modo adjust y notifica el id', async () => {
    const onSave = vi.fn()
    await renderEditor({
      onSave,
      routine: { id: 1, name: '', programNames: ['Hipertrofia inicial'] },
    })

    await waitFor(() => screen.getByLabelText(/Nombre de la rutina/i))

    fireEvent.change(screen.getByLabelText(/Nombre de la rutina/i), {
      target: { value: 'Rutina de fuerza' },
    })

    // Con nombre y programas pero sin ejercicio.
    fireEvent.click(screen.getByRole('button', { name: 'Crear rutina ajustada' }))
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Añade al menos un ejercicio a la rutina.'),
    )
    expect(createMock).not.toHaveBeenCalled()

    // Añadir un ejercicio al bloque.
    const addExerciseSelect = screen
      .getAllByRole('combobox')
      .find((el) =>
        Array.from((el as HTMLSelectElement).options).some(
          (o) => o.text === 'Añadir ejercicio',
        ),
      ) as HTMLSelectElement
    expect(addExerciseSelect).toBeInTheDocument()
    fireEvent.change(addExerciseSelect, { target: { value: '1' } })
    const addButton = addExerciseSelect.nextElementSibling as HTMLButtonElement
    fireEvent.click(addButton)

    fireEvent.click(screen.getByRole('button', { name: 'Crear rutina ajustada' }))

    await waitFor(() => expect(createMock).toHaveBeenCalled())
    const input = createMock.mock.calls[0][0]
    expect(input.name).toBe('Rutina de fuerza')
    expect(input.programIds).toEqual([1])
    expect(input.exerciseIds).toEqual([1])
    expect(input.structure.blocks.length).toBeGreaterThan(0)
    expect(onSave).toHaveBeenCalledWith(99)
  })

  it('editar sobrescribe la rutina existente con updateManualRoutine', async () => {
    const onSave = vi.fn()
    await renderEditor({
      mode: 'edit',
      routine: {
        id: 7,
        name: 'Rutina existente',
        programNames: ['Resistencia general'],
      },
      onSave,
    })

    await waitFor(() => screen.getByLabelText(/Nombre de la rutina/i))

    fireEvent.change(screen.getByLabelText(/Nombre de la rutina/i), {
      target: { value: 'Rutina corregida' },
    })

    const addExerciseSelect = screen
      .getAllByRole('combobox')
      .find((el) =>
        Array.from((el as HTMLSelectElement).options).some(
          (o) => o.text === 'Añadir ejercicio',
        ),
      ) as HTMLSelectElement
    fireEvent.change(addExerciseSelect, { target: { value: '2' } })
    fireEvent.click(addExerciseSelect.nextElementSibling as HTMLButtonElement)

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(updateMock).toHaveBeenCalled())
    const [routineId, input] = updateMock.mock.calls[0]
    expect(routineId).toBe(7)
    expect(input.name).toBe('Rutina corregida')
    expect(input.programIds).toEqual([2])
    expect(onSave).toHaveBeenCalledWith(7)
  })
})
