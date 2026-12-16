import { beforeEach, describe, expect, it, vi } from 'vitest'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('../../http/apiClient', () => ({ default: { get } }))

import { HttpGeneratedRoutinesReportRepository } from './HttpGeneratedRoutinesReportRepository'
import { mapGeneratedRoutinesReport } from './generatedRoutinesReportMapper'

const API_PAGE = {
  program: { id: 4, name: 'Fuerza avanzada' },
  routines: [
    {
      routineId: 8,
      routineName: 'Fuerza avanzada — progresión',
      creatorId: 13,
      creatorName: 'Rafael Nadal',
      date: '2026-11-15T00:00:00.000Z',
      parameters: {
        strength: 0.8,
        cardio: 0.2,
        flexibility: 0,
        exercisesNumber: 5,
      },
    },
  ],
  total: 1,
  page: 1,
  limit: 20,
  totalPages: 1,
  summary: {
    total: 1,
    creatorsSummary: { '13': 1 },
    byMonth: [{ month: '2026-11', creatorsSummary: { '13': 1 } }],
  },
}

beforeEach(() => {
  get.mockReset()
})

describe('mapGeneratedRoutinesReport', () => {
  it('conserva los campos del dominio y el resumen del API', () => {
    const mapped = mapGeneratedRoutinesReport(API_PAGE)

    expect(mapped).toEqual({
      program: API_PAGE.program,
      routines: API_PAGE.routines,
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
      summary: API_PAGE.summary,
    })
  })

  it('copia el resumen para no compartir referencias con la respuesta del API', () => {
    const mapped = mapGeneratedRoutinesReport(API_PAGE)

    mapped.summary.creatorsSummary[13] = 9
    mapped.summary.byMonth[0].creatorsSummary[13] = 9

    expect(API_PAGE.summary.creatorsSummary[13]).toBe(1)
    expect(API_PAGE.summary.byMonth[0].creatorsSummary[13]).toBe(1)
  })
})

describe('HttpGeneratedRoutinesReportRepository', () => {
  it('consulta el reporte con programa, orden y paginación', async () => {
    get.mockResolvedValueOnce({ data: API_PAGE })

    const report = await new HttpGeneratedRoutinesReportRepository().getReport({
      programId: 4,
      sortBy: 'creatorName',
      sortOrder: 'asc',
      page: 2,
      limit: 10,
    })

    expect(get).toHaveBeenCalledWith('/report/routine', {
      params: {
        programId: 4,
        sortBy: 'creatorName',
        sortOrder: 'asc',
        page: 2,
        limit: 10,
      },
    })
    expect(report.routines).toHaveLength(1)
    expect(report.program).toEqual({ id: 4, name: 'Fuerza avanzada' })
  })

  it('exporta el PDF con los mismos parámetros y lee el nombre de Content-Disposition', async () => {
    const content = new Blob(['pdf'], { type: 'application/pdf' })
    get.mockResolvedValueOnce({
      data: content,
      headers: {
        'content-disposition': 'attachment; filename="rutinas-fuerza-avanzada.pdf"',
      },
    })

    const pdf = await new HttpGeneratedRoutinesReportRepository().exportPdf({
      programId: 4,
      sortBy: 'date',
      sortOrder: 'desc',
      page: 1,
      limit: 100,
    })

    expect(get).toHaveBeenCalledWith('/report/routine', {
      params: {
        programId: 4,
        sortBy: 'date',
        sortOrder: 'desc',
        page: 1,
        limit: 100,
        format: 'pdf',
      },
      responseType: 'blob',
    })
    expect(pdf).toEqual({
      content,
      fileName: 'rutinas-fuerza-avanzada.pdf',
    })
  })

  it('usa un nombre de archivo de reserva si CORS no expone Content-Disposition', async () => {
    const content = new Blob(['pdf'])
    get.mockResolvedValueOnce({ data: content, headers: {} })

    const pdf = await new HttpGeneratedRoutinesReportRepository().exportPdf({
      programId: 4,
    })

    expect(pdf.fileName).toBe('reporte-rutinas-autogeneradas-programa-4.pdf')
  })

  it('propaga el mensaje de error del API al cargar el reporte', async () => {
    get.mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { error: { message: 'El programa no existe.' } } },
    })

    await expect(
      new HttpGeneratedRoutinesReportRepository().getReport({ programId: 99 }),
    ).rejects.toThrow('El programa no existe.')
  })

  it('usa el mensaje de reserva al exportar si el error no trae detalle', async () => {
    get.mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: {} },
    })

    await expect(
      new HttpGeneratedRoutinesReportRepository().exportPdf({ programId: 4 }),
    ).rejects.toThrow('No se pudo exportar el reporte a PDF.')
  })
})
