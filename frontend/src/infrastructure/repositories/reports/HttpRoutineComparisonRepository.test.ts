import { beforeEach, describe, expect, it, vi } from 'vitest'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('../../http/apiClient', () => ({ default: { get } }))

import { HttpRoutineComparisonRepository } from './HttpRoutineComparisonRepository'
import { mapRoutineComparison } from './routineComparisonMapper'

const API_COMPARISON = {
  routines: [
    {
      id: 3,
      name: 'Fuerza tren superior',
      programs: [{ id: 1, name: 'Hipertrofia' }],
      validationStatus: 'Aprobada',
      declaredParameters: {
        exercisesNumber: 6,
        strength: 0.67,
        cardio: 0.17,
        flexibility: 0.16,
      },
      exerciseCount: 6,
      muscleGroupDistribution: [
        { muscleGroupId: 2, name: 'Pecho', exercises: 3, percentage: 30 },
        { muscleGroupId: 3, name: 'Espalda', exercises: 2, percentage: 20 },
      ],
      intensityDistribution: [
        { intensity: 'Alto' as const, exercises: 2, percentage: 33 },
        { intensity: 'Medio' as const, exercises: 3, percentage: 50 },
        { intensity: 'Bajo' as const, exercises: 1, percentage: 17 },
      ],
      typeProportions: [
        { type: 'FUERZA' as const, declaredPercentage: 67, exercisesOfType: 5 },
      ],
      criteria: [
        {
          code: 'MUSCLE_BALANCE' as const,
          name: 'Reparto muscular',
          status: 'MET' as const,
          message: 'Ningún grupo concentra más de la mitad.',
        },
      ],
      balance: { criteriaMet: 4, criteriaEvaluated: 5, balanced: false },
    },
  ],
  comparison: {
    muscleGroups: [
      {
        muscleGroupId: 2,
        name: 'Pecho',
        percentages: [{ routineId: 3, percentage: 30 }],
      },
    ],
    intensities: [
      {
        intensity: 'Alto' as const,
        percentages: [{ routineId: 3, percentage: 33 }],
      },
    ],
    criteria: [
      {
        code: 'MUSCLE_BALANCE' as const,
        name: 'Reparto muscular',
        results: [{ routineId: 3, status: 'MET' as const }],
      },
    ],
    balanceRanking: [
      {
        routineId: 3,
        criteriaMet: 4,
        criteriaEvaluated: 5,
        balanced: false,
      },
    ],
  },
}

const API_PROGRAM_ROUTINES_PAGE_1 = {
  program: { programId: 1, name: 'Hipertrofia' },
  routines: [
    { id: 3, name: 'Fuerza tren superior', is_deleted: false },
    { id: 4, name: 'Rutina eliminada', is_deleted: true },
  ],
  total: 3,
  page: 1,
  limit: 100,
  totalPages: 2,
}

const API_PROGRAM_ROUTINES_PAGE_2 = {
  program: { programId: 1, name: 'Hipertrofia' },
  routines: [{ id: 5, name: 'Empuje y tracción', is_deleted: false }],
  total: 3,
  page: 2,
  limit: 100,
  totalPages: 2,
}

beforeEach(() => {
  get.mockReset()
})

describe('mapRoutineComparison', () => {
  it('copia la respuesta del API para no compartir referencias', () => {
    const mapped = mapRoutineComparison(API_COMPARISON)

    expect(mapped).toEqual(API_COMPARISON)

    mapped.routines[0].muscleGroupDistribution[0].name = 'Cambio'
    mapped.comparison.criteria[0].results[0].status = 'NOT_MET'

    expect(API_COMPARISON.routines[0].muscleGroupDistribution[0].name).toBe(
      'Pecho',
    )
    expect(API_COMPARISON.comparison.criteria[0].results[0].status).toBe('MET')
  })
})

describe('HttpRoutineComparisonRepository', () => {
  it('consulta la comparación con los ids separados por coma', async () => {
    get.mockResolvedValueOnce({ data: API_COMPARISON })

    const comparison =
      await new HttpRoutineComparisonRepository().compare([3, 5])

    expect(get).toHaveBeenCalledWith('/routines/comparison', {
      params: { ids: '3,5' },
    })
    expect(comparison.routines).toHaveLength(1)
    expect(comparison.comparison.balanceRanking).toHaveLength(1)
  })

  it('exporta el PDF con los mismos ids y lee Content-Disposition', async () => {
    const content = new Blob(['pdf'], { type: 'application/pdf' })
    get.mockResolvedValueOnce({
      data: content,
      headers: {
        'content-disposition':
          'attachment; filename="reporte-comparacion-rutinas.pdf"',
      },
    })

    const pdf = await new HttpRoutineComparisonRepository().exportPdf([3, 5])

    expect(get).toHaveBeenCalledWith('/routines/comparison', {
      params: { ids: '3,5', format: 'pdf' },
      responseType: 'blob',
    })
    expect(pdf).toEqual({
      content,
      fileName: 'reporte-comparacion-rutinas.pdf',
    })
  })

  it('usa un nombre de archivo de reserva si falta Content-Disposition', async () => {
    const content = new Blob(['pdf'])
    get.mockResolvedValueOnce({ data: content, headers: {} })

    const pdf = await new HttpRoutineComparisonRepository().exportPdf([3, 5])

    expect(pdf.fileName).toBe('reporte-comparacion-rutinas.pdf')
    expect(pdf.content).toBe(content)
  })

  it('carga todas las páginas de rutinas del programa y omite las eliminadas', async () => {
    get
      .mockResolvedValueOnce({ data: API_PROGRAM_ROUTINES_PAGE_1 })
      .mockResolvedValueOnce({ data: API_PROGRAM_ROUTINES_PAGE_2 })

    const routines =
      await new HttpRoutineComparisonRepository().getProgramRoutines(1)

    expect(get).toHaveBeenNthCalledWith(1, '/programs/1/routines', {
      params: { page: 1, limit: 100 },
    })
    expect(get).toHaveBeenNthCalledWith(2, '/programs/1/routines', {
      params: { page: 2, limit: 100 },
    })
    expect(routines).toEqual([
      { id: 3, name: 'Fuerza tren superior' },
      { id: 5, name: 'Empuje y tracción' },
    ])
  })

  it('propaga un mensaje de error al fallar la comparación', async () => {
    get.mockRejectedValueOnce(new Error('Rutina inactiva'))

    await expect(
      new HttpRoutineComparisonRepository().compare([3, 5]),
    ).rejects.toThrow('Rutina inactiva')
  })
})
