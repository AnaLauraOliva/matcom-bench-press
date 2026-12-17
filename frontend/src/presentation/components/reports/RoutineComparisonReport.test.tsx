import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { RoutineComparison } from '../../../domain/entities/RoutineComparison'

const { compare, exportPdf, getProgramRoutines } = vi.hoisted(() => ({
  compare: vi.fn(),
  exportPdf: vi.fn(),
  getProgramRoutines: vi.fn(),
}))

vi.mock(
  '../../../infrastructure/repositories/reports/routineComparisonRepositoryFactory',
  () => ({
    createRoutineComparisonRepository: () => ({
      compare,
      exportPdf,
      getProgramRoutines,
    }),
  }),
)

import RoutineComparisonReport from './RoutineComparisonReport'

const PROGRAMS = [
  { id: 1, name: 'Hipertrofia inicial' },
  { id: 2, name: 'Resistencia general' },
]

const PROGRAM_1_ROUTINES = [
  { id: 1, name: 'Fuerza tren superior' },
  { id: 2, name: 'Empuje y tracción' },
  { id: 3, name: 'Piernas completas' },
]

const PROGRAM_2_ROUTINES = [
  { id: 4, name: 'Circuito metabólico' },
  { id: 5, name: 'Resistencia aeróbica' },
]

const COMPARISON: RoutineComparison = {
  routines: [
    {
      id: 1,
      name: 'Fuerza tren superior',
      programs: [{ id: 1, name: 'Hipertrofia inicial' }],
      validationStatus: 'Aprobada',
      declaredParameters: {
        exercisesNumber: 6,
        strength: 0.8,
        cardio: 0.1,
        flexibility: 0.1,
      },
      exerciseCount: 6,
      muscleGroupDistribution: [
        { muscleGroupId: 1, name: 'Pecho', exercises: 3, percentage: 50 },
        { muscleGroupId: 2, name: 'Espalda', exercises: 3, percentage: 50 },
      ],
      intensityDistribution: [
        { intensity: 'Alto', exercises: 3, percentage: 50 },
        { intensity: 'Bajo', exercises: 3, percentage: 50 },
      ],
      typeProportions: [
        { type: 'FUERZA', declaredPercentage: 80, exercisesOfType: 6 },
      ],
      criteria: [
        {
          code: 'MUSCLE_BALANCE',
          name: 'Reparto sin grupo dominante',
          status: 'MET',
          message: 'Ningún grupo concentra más de la mitad.',
        },
        {
          code: 'INTENSITY_BALANCE',
          name: 'Carga de intensidad controlada',
          status: 'NOT_MET',
          message: 'La intensidad alta supera el límite.',
        },
      ],
      balance: { criteriaMet: 1, criteriaEvaluated: 2, balanced: false },
    },
    {
      id: 2,
      name: 'Empuje y tracción',
      programs: [{ id: 1, name: 'Hipertrofia inicial' }],
      validationStatus: 'Pendiente',
      declaredParameters: {
        exercisesNumber: 5,
        strength: 0.7,
        cardio: 0.2,
        flexibility: 0.1,
      },
      exerciseCount: 5,
      muscleGroupDistribution: [
        { muscleGroupId: 1, name: 'Pecho', exercises: 2, percentage: 40 },
        { muscleGroupId: 2, name: 'Espalda', exercises: 2, percentage: 40 },
      ],
      intensityDistribution: [
        { intensity: 'Alto', exercises: 1, percentage: 20 },
        { intensity: 'Bajo', exercises: 4, percentage: 80 },
      ],
      typeProportions: [
        { type: 'FUERZA', declaredPercentage: 70, exercisesOfType: 5 },
      ],
      criteria: [
        {
          code: 'MUSCLE_BALANCE',
          name: 'Reparto sin grupo dominante',
          status: 'NOT_EVALUABLE',
          message: 'Faltan datos para evaluar el reparto.',
        },
        {
          code: 'INTENSITY_BALANCE',
          name: 'Carga de intensidad controlada',
          status: 'NOT_MET',
          message: 'La intensidad alta supera el límite.',
        },
      ],
      balance: { criteriaMet: 0, criteriaEvaluated: 2, balanced: false },
    },
  ],
  comparison: {
    muscleGroups: [
      {
        muscleGroupId: 1,
        name: 'Pecho',
        percentages: [
          { routineId: 1, percentage: 50 },
          { routineId: 2, percentage: 40 },
        ],
      },
      {
        muscleGroupId: 2,
        name: 'Espalda',
        percentages: [
          { routineId: 1, percentage: 50 },
          { routineId: 2, percentage: 40 },
        ],
      },
    ],
    intensities: [
      {
        intensity: 'Alto',
        percentages: [
          { routineId: 1, percentage: 50 },
          { routineId: 2, percentage: 20 },
        ],
      },
      {
        intensity: 'Bajo',
        percentages: [
          { routineId: 1, percentage: 50 },
          { routineId: 2, percentage: 80 },
        ],
      },
    ],
    criteria: [
      {
        code: 'MUSCLE_BALANCE',
        name: 'Reparto sin grupo dominante',
        results: [
          { routineId: 1, status: 'MET' },
          { routineId: 2, status: 'NOT_EVALUABLE' },
        ],
      },
      {
        code: 'INTENSITY_BALANCE',
        name: 'Carga de intensidad controlada',
        results: [
          { routineId: 1, status: 'NOT_MET' },
          { routineId: 2, status: 'NOT_MET' },
        ],
      },
    ],
    balanceRanking: [
      {
        routineId: 1,
        criteriaMet: 1,
        criteriaEvaluated: 2,
        balanced: false,
      },
      {
        routineId: 2,
        criteriaMet: 0,
        criteriaEvaluated: 2,
        balanced: false,
      },
    ],
  },
}

afterEach(() => {
  cleanup()
  compare.mockReset()
  exportPdf.mockReset()
  getProgramRoutines.mockReset()
  vi.restoreAllMocks()
})

describe('RoutineComparisonReport', () => {
  it('muestra un aviso y no consulta si no hay programas', () => {
    render(<RoutineComparisonReport programs={[]} />)

    expect(
      screen.getByText('No hay programas disponibles para consultar este reporte.'),
    ).toBeInTheDocument()
    expect(getProgramRoutines).not.toHaveBeenCalled()
    expect(compare).not.toHaveBeenCalled()
  })

  it('muestra el mensaje de alcance solo si se recibe', async () => {
    const message =
      'Solo puedes comparar rutinas de los programas que puedes generar.'
    getProgramRoutines.mockResolvedValue(PROGRAM_1_ROUTINES)
    compare.mockResolvedValue(COMPARISON)

    const { unmount } = render(<RoutineComparisonReport programs={PROGRAMS} />)
    expect(screen.queryByText(message)).not.toBeInTheDocument()
    await screen.findByRole('heading', { name: 'Distribución por grupo muscular' })
    unmount()

    render(
      <RoutineComparisonReport
        programs={PROGRAMS}
        programScopeMessage={message}
      />,
    )
    expect(screen.getByText(message)).toBeInTheDocument()
    await screen.findByRole('heading', { name: 'Distribución por grupo muscular' })
  })

  it('carga las rutinas del programa, preselecciona las dos primeras y muestra gráficos, resumen y criterios', async () => {
    getProgramRoutines.mockResolvedValue(PROGRAM_1_ROUTINES)
    compare.mockResolvedValue(COMPARISON)

    render(<RoutineComparisonReport programs={PROGRAMS} />)

    expect(await screen.findByRole('heading', { name: 'Distribución por grupo muscular' })).toBeInTheDocument()
    expect(getProgramRoutines).toHaveBeenCalledWith(1)
    expect(compare).toHaveBeenCalledWith([1, 2])

    expect(
      screen.getByRole('img', {
        name: /Distribución por grupo muscular/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: /Distribución por intensidad/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('table', { name: 'Distribución por grupo muscular' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('table', { name: 'Distribución por intensidad' }),
    ).not.toBeInTheDocument()

    const criteriaTable = screen.getByRole('table', {
      name: 'Criterios de equilibrio por rutina',
    })
    expect(within(criteriaTable).getAllByText('Cumplido')).toHaveLength(1)
    expect(within(criteriaTable).getAllByText('No cumplido')).toHaveLength(2)
    expect(within(criteriaTable).getAllByText('No evaluable')).toHaveLength(1)
    expect(
      within(criteriaTable).getByText('Ningún grupo concentra más de la mitad.'),
    ).toBeInTheDocument()

    expect(screen.getAllByText('Fuerza tren superior').length).toBeGreaterThan(0)
    expect(screen.getByText('Aprobada')).toBeInTheDocument()
    expect(screen.getByText('6/6 ejercicios')).toBeInTheDocument()
    expect(screen.getByText('5/5 ejercicios')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Exportar a PDF/i })).toBeEnabled()
  })

  it('avisa y no compara si el programa tiene menos de dos rutinas', async () => {
    getProgramRoutines.mockResolvedValue([
      { id: 1, name: 'Fuerza tren superior' },
    ])

    render(<RoutineComparisonReport programs={PROGRAMS} />)

    expect(
      await screen.findByText(
        'El programa necesita al menos dos rutinas para comparar.',
      ),
    ).toBeInTheDocument()
    expect(compare).not.toHaveBeenCalled()
    expect(
      screen.queryByRole('button', { name: 'Primera rutina a comparar' }),
    ).not.toBeInTheDocument()
  })

  it('cambia una rutina excluyendo la seleccionada en el otro selector', async () => {
    getProgramRoutines.mockResolvedValue(PROGRAM_1_ROUTINES)
    compare.mockResolvedValue(COMPARISON)

    render(<RoutineComparisonReport programs={PROGRAMS} />)
    await screen.findByRole('heading', { name: 'Distribución por grupo muscular' })

    fireEvent.click(
      screen.getByRole('button', { name: 'Segunda rutina a comparar' }),
    )
    expect(
      screen.queryByRole('option', { name: 'Fuerza tren superior' }),
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('option', { name: 'Piernas completas' }))

    await waitFor(() => expect(compare).toHaveBeenLastCalledWith([1, 3]))
  })

  it('cambia de programa y preselecciona las dos primeras rutinas del nuevo programa', async () => {
    getProgramRoutines.mockImplementation((programId: number) =>
      Promise.resolve(
        programId === 1 ? PROGRAM_1_ROUTINES : PROGRAM_2_ROUTINES,
      ),
    )
    compare.mockResolvedValue(COMPARISON)

    render(<RoutineComparisonReport programs={PROGRAMS} />)
    await screen.findByRole('heading', { name: 'Distribución por grupo muscular' })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Programa de la comparación de rutinas',
      }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Resistencia general' }))

    await waitFor(() => expect(getProgramRoutines).toHaveBeenLastCalledWith(2))
    await waitFor(() => expect(compare).toHaveBeenLastCalledWith([4, 5]))
  })

  it('muestra un error si falla la carga de la comparación', async () => {
    getProgramRoutines.mockResolvedValue(PROGRAM_1_ROUTINES)
    compare.mockRejectedValueOnce(new Error('No se pudo comparar'))

    render(<RoutineComparisonReport programs={PROGRAMS} />)

    expect(
      await screen.findByText('No se pudo cargar la comparación de rutinas.'),
    ).toBeInTheDocument()
  })

  it('exporta el PDF de las rutinas comparadas y descarga el archivo', async () => {
    const blob = new Blob(['pdf'], { type: 'application/pdf' })
    const createObjectURL = vi.fn().mockReturnValue('blob:comparacion')
    const revokeObjectURL = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectURL,
      configurable: true,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectURL,
      configurable: true,
    })
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})
    getProgramRoutines.mockResolvedValue(PROGRAM_1_ROUTINES)
    compare.mockResolvedValue(COMPARISON)
    exportPdf.mockResolvedValueOnce({
      content: blob,
      fileName: 'reporte-comparacion-rutinas.pdf',
    })

    render(<RoutineComparisonReport programs={PROGRAMS} />)
    await screen.findByRole('heading', { name: 'Distribución por grupo muscular' })
    fireEvent.click(screen.getByRole('button', { name: /Exportar a PDF/i }))

    await waitFor(() => expect(exportPdf).toHaveBeenCalledWith([1, 2]))
    expect(createObjectURL).toHaveBeenCalledWith(blob)
    expect(clickSpy).toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:comparacion')
  })
})
