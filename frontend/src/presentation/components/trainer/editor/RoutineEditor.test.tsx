import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Exercise } from '../../../../domain/entities/Exercise'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'

const {
  create: createMock,
  update: updateMock,
  getMuscleGroups: getMuscleGroupsMock,
} = vi.hoisted(() => ({
  create: vi.fn().mockResolvedValue(99),
  update: vi.fn().mockResolvedValue(undefined),
  getMuscleGroups: vi.fn().mockResolvedValue([]),
}))

vi.mock('../../../../infrastructure/repositories/routines/routineRepositoryFactory', () => ({
  createRoutineRepository: vi.fn(() => ({
    createManualRoutine: createMock,
    updateManualRoutine: updateMock,
    getAll: vi.fn().mockResolvedValue([]),
    getStructure: vi.fn().mockResolvedValue({ blocks: [], hasStructure: false }),
  })),
}))

vi.mock('../../../../infrastructure/repositories/programs/programRepositoryFactory', () => ({
  createProgramRepository: vi.fn(() => ({
    getMuscleGroups: getMuscleGroupsMock,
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
  getMuscleGroupsMock.mockClear()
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
    fireEvent.click(
      screen.getByRole('button', { name: 'Seleccionar ejercicio para añadir' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Press de banca' }))
    fireEvent.click(screen.getByRole('button', { name: 'Añadir ejercicio' }))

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

    fireEvent.click(
      screen.getByRole('button', { name: 'Seleccionar ejercicio para añadir' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Curl de bíceps' }))
    fireEvent.click(screen.getByRole('button', { name: 'Añadir ejercicio' }))

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(updateMock).toHaveBeenCalled())
    const [routineId, input] = updateMock.mock.calls[0]
    expect(routineId).toBe(7)
    expect(input.name).toBe('Rutina corregida')
    expect(input.programIds).toEqual([2])
    expect(onSave).toHaveBeenCalledWith(7)
  })

  it('muestra el mensaje del backend cuando falla el guardado', async () => {
    updateMock.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        data: {
          error: {
            message:
              'Los ejercicios cubren 2 de 5 grupos musculares del programa "Hipertrofia inicial".',
          },
        },
      },
    })

    await renderEditor({
      mode: 'edit',
      routine: {
        id: 9,
        name: 'Rutina existente',
        programNames: ['Hipertrofia inicial'],
      },
    })

    await waitFor(() => screen.getByLabelText(/Nombre de la rutina/i))

    fireEvent.click(
      screen.getByRole('button', { name: 'Seleccionar ejercicio para añadir' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Press de banca' }))
    fireEvent.click(screen.getByRole('button', { name: 'Añadir ejercicio' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Los ejercicios cubren 2 de 5 grupos musculares',
      ),
    )
  })

  it('muestra los grupos musculares que deben cubrir los programas', async () => {
    getMuscleGroupsMock.mockResolvedValueOnce([{ id: 1, name: 'Pectorales' }])

    await renderEditor({
      mode: 'edit',
      routine: {
        id: 10,
        name: 'Rutina existente',
        programNames: ['Hipertrofia inicial'],
      },
    })

    await waitFor(() =>
      expect(screen.getByText('Grupos musculares a cubrir')).toBeInTheDocument(),
    )
    expect(screen.getByText(/Pectorales/)).toBeInTheDocument()
    expect(getMuscleGroupsMock).toHaveBeenCalledWith(1)
  })

  it('permite cambiar el tipo de un bloque existente con ejercicios', async () => {
    await renderEditor({
      mode: 'edit',
      routine: {
        id: 11,
        name: 'Rutina existente',
        programNames: ['Hipertrofia inicial'],
      },
      structure: {
        hasStructure: true,
        blocks: [
          {
            type: 'Serie',
            order: 1,
            duration: null,
            repetitions: 3,
            rest: null,
            exercises: [
              {
                exerciseId: 1,
                exerciseName: 'Press de banca',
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
      },
    })

    await waitFor(() => screen.getByLabelText(/Nombre de la rutina/i))

    const typeSelect = screen.getByRole('button', { name: 'Tipo de bloque' })
    expect(typeSelect).not.toBeDisabled()

    fireEvent.click(typeSelect)
    fireEvent.click(screen.getByRole('option', { name: 'Circuito' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(updateMock).toHaveBeenCalled())
    const [, input] = updateMock.mock.calls[0]
    expect(input.structure.blocks[0].type).toBe('Circuito')
  })

  it('permite reordenar los bloques y guarda el nuevo orden', async () => {
    await renderEditor({
      mode: 'edit',
      routine: {
        id: 8,
        name: 'Rutina existente',
        programNames: ['Hipertrofia inicial'],
      },
      structure: {
        hasStructure: true,
        blocks: [
          {
            type: 'Calentamiento',
            order: 1,
            duration: 5,
            repetitions: null,
            rest: null,
            exercises: [],
            blocks: [],
          },
          {
            type: 'Serie',
            order: 2,
            duration: null,
            repetitions: 3,
            rest: null,
            exercises: [
              {
                exerciseId: 1,
                exerciseName: 'Press de banca',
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
      },
    })

    await waitFor(() => screen.getByLabelText(/Nombre de la rutina/i))

    fireEvent.click(screen.getAllByRole('button', { name: 'Bajar bloque' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(updateMock).toHaveBeenCalled())
    const [, input] = updateMock.mock.calls[0]
    expect(
      input.structure.blocks.map((block: { type: string }) => block.type),
    ).toEqual(['Serie', 'Calentamiento'])
  })
})
