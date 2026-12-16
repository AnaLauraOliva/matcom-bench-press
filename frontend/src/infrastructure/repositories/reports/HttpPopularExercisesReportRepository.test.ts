import { beforeEach, describe, expect, it, vi } from 'vitest'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('../../http/apiClient', () => ({ default: { get } }))

import { HttpPopularExercisesReportRepository } from './HttpPopularExercisesReportRepository'
import {
  mapPopularExercisesReport,
  type ApiPopularExercisesReport,
} from './popularExercisesReportMapper'

const API_RESPONSE: ApiPopularExercisesReport = {
  program: { programId: 4, name: 'Fuerza avanzada' },
  totalFinalRoutines: 4,
  exercises: [
    {
      rank: 1,
      exerciseId: 8,
      name: 'Press de banca',
      intensity: 'ALTA',
      muscleGroups: [{ id: 1, name: 'Pectorales' }],
      routinesCount: 4,
      usagePercentage: 100,
    },
  ],
  summary: {
    totalFinalRoutines: 4,
    distinctExercises: 1,
    totalUses: 4,
    usageByIntensity: [
      { intensity: 'ALTA', exercises: 1, uses: 4, percentage: 100 },
    ],
    usageByMuscleGroup: [
      { muscleGroupId: 1, name: 'Pectorales', exercises: 1, uses: 4, percentage: 100 },
    ],
  },
}

beforeEach(() => {
  get.mockReset()
})

describe('mapPopularExercisesReport', () => {
  it('convierte intensidades del API y conserva el resumen', () => {
    const mapped = mapPopularExercisesReport({
      ...API_RESPONSE,
      summary: {
        ...API_RESPONSE.summary,
        usageByIntensity: [
          { intensity: 'BAJA', exercises: 1, uses: 1, percentage: 10 },
          { intensity: 'MEDIA', exercises: 1, uses: 2, percentage: 20 },
          { intensity: 'ALTA', exercises: 1, uses: 7, percentage: 70 },
        ],
      },
    })

    expect(mapped.program).toEqual({ id: 4, name: 'Fuerza avanzada' })
    expect(mapped.exercises[0].intensity).toBe('Alto')
    expect(mapped.summary.usageByIntensity.map((entry) => entry.intensity)).toEqual([
      'Bajo',
      'Medio',
      'Alto',
    ])
    expect(mapped.summary.usageByMuscleGroup).toEqual(
      API_RESPONSE.summary.usageByMuscleGroup,
    )
  })

  it('copia los grupos musculares para no compartir referencias con el API', () => {
    const mapped = mapPopularExercisesReport(API_RESPONSE)

    mapped.exercises[0].muscleGroups[0].name = 'Cambiado'

    expect(API_RESPONSE.exercises[0].muscleGroups[0].name).toBe('Pectorales')
  })
})

describe('HttpPopularExercisesReportRepository', () => {
  it('consulta el reporte con programa, límite y orden', async () => {
    get.mockResolvedValueOnce({ data: API_RESPONSE })

    const report = await new HttpPopularExercisesReportRepository().getReport({
      programId: 4,
      limit: 10,
      sortBy: 'name',
      sortOrder: 'asc',
    })

    expect(get).toHaveBeenCalledWith('/programs/4/top-exercises', {
      params: { limit: 10, sortBy: 'name', sortOrder: 'asc' },
    })
    expect(report.program).toEqual({ id: 4, name: 'Fuerza avanzada' })
    expect(report.exercises).toHaveLength(1)
  })

  it('exporta el PDF con el mismo orden y lee Content-Disposition', async () => {
    const content = new Blob(['pdf'], { type: 'application/pdf' })
    get.mockResolvedValueOnce({
      data: content,
      headers: {
        'content-disposition':
          'attachment; filename="reporte-ejercicios-frecuentes-programa-4.pdf"',
      },
    })

    const pdf = await new HttpPopularExercisesReportRepository().exportPdf({
      programId: 4,
      limit: 10,
      sortBy: 'usagePercentage',
      sortOrder: 'desc',
    })

    expect(get).toHaveBeenCalledWith('/programs/4/top-exercises', {
      params: {
        limit: 10,
        sortBy: 'usagePercentage',
        sortOrder: 'desc',
        format: 'pdf',
      },
      responseType: 'blob',
    })
    expect(pdf).toEqual({
      content,
      fileName: 'reporte-ejercicios-frecuentes-programa-4.pdf',
    })
  })

  it('usa un nombre de reserva si CORS no expone Content-Disposition', async () => {
    const content = new Blob(['pdf'])
    get.mockResolvedValueOnce({ data: content, headers: {} })

    const pdf = await new HttpPopularExercisesReportRepository().exportPdf({
      programId: 4,
    })

    expect(pdf.fileName).toBe(
      'reporte-ejercicios-frecuentes-programa-4.pdf',
    )
  })

  it('propaga el mensaje de error del API al cargar el reporte', async () => {
    get.mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { error: { message: 'No tienes acceso al programa.' } } },
    })

    await expect(
      new HttpPopularExercisesReportRepository().getReport({ programId: 99 }),
    ).rejects.toThrow('No tienes acceso al programa.')
  })

  it('usa el mensaje de reserva al exportar si el error no trae detalle', async () => {
    get.mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: {} },
    })

    await expect(
      new HttpPopularExercisesReportRepository().exportPdf({ programId: 4 }),
    ).rejects.toThrow('No se pudo exportar el reporte a PDF.')
  })
})
