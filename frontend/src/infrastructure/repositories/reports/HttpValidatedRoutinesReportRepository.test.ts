import { beforeEach, describe, expect, it, vi } from 'vitest'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('../../http/apiClient', () => ({ default: { get } }))

import { HttpValidatedRoutinesReportRepository } from './HttpValidatedRoutinesReportRepository'
import { mapValidatedRoutinesReport } from './validatedRoutinesReportMapper'

const API_PAGE = {
  validator: { id: 6, name: 'Satoru Gojo' },
  validations: [
    {
      validationId: 12,
      routineId: 3,
      routineName: 'Movilidad general',
      programs: [{ id: 3, name: 'Movilidad y Bienestar' }],
      state: 'Aprobada' as const,
      validationDate: '2026-12-10T00:00:00.000Z',
      observations: 'Cumple con los requisitos del programa',
    },
    {
      validationId: 9,
      routineId: 2,
      routineName: 'Fuerza tren inferior',
      programs: [{ id: 1, name: 'Hipertrofia inicial' }],
      state: 'Rechazada' as const,
      validationDate: '2026-11-28T00:00:00.000Z',
      observations: 'Falta trabajo de flexibilidad',
    },
  ],
  total: 2,
  page: 1,
  limit: 20,
  totalPages: 1,
  summary: {
    total: 2,
    approved: 1,
    rejected: 1,
    byMonth: [{ month: '2026-12', approved: 1, rejected: 0 }],
  },
}

beforeEach(() => {
  get.mockReset()
})

describe('mapValidatedRoutinesReport', () => {
  it('conserva los campos del dominio y el resumen del API', () => {
    const mapped = mapValidatedRoutinesReport(API_PAGE)

    expect(mapped).toEqual({
      validator: API_PAGE.validator,
      validations: API_PAGE.validations,
      total: 2,
      page: 1,
      limit: 20,
      totalPages: 1,
      summary: API_PAGE.summary,
    })
  })

  it('copia el resumen para no compartir referencias con la respuesta del API', () => {
    const mapped = mapValidatedRoutinesReport(API_PAGE)

    mapped.summary.byMonth[0].approved = 9

    expect(API_PAGE.summary.byMonth[0].approved).toBe(1)
  })
})

describe('HttpValidatedRoutinesReportRepository', () => {
  it('consulta las validaciones del revisor con orden y paginación', async () => {
    get.mockResolvedValueOnce({ data: API_PAGE })

    const report = await new HttpValidatedRoutinesReportRepository().getReport({
      validatorId: 6,
      sortBy: 'observations',
      sortOrder: 'asc',
      page: 2,
      limit: 10,
    })

    expect(get).toHaveBeenCalledWith('/validators/6/routines', {
      params: {
        sortBy: 'observations',
        sortOrder: 'asc',
        page: 2,
        limit: 10,
      },
    })
    expect(report.validations).toHaveLength(2)
    expect(report.validator).toEqual({ id: 6, name: 'Satoru Gojo' })
  })

  it('omite los parámetros no definidos al consultar', async () => {
    get.mockResolvedValueOnce({ data: API_PAGE })

    await new HttpValidatedRoutinesReportRepository().getReport({ validatorId: 6 })

    expect(get).toHaveBeenCalledWith('/validators/6/routines', { params: {} })
  })

  it('exporta el PDF con el revisor, orden y formato y lee el nombre de Content-Disposition', async () => {
    const content = new Blob(['pdf'], { type: 'application/pdf' })
    get.mockResolvedValueOnce({
      data: content,
      headers: {
        'content-disposition': 'attachment; filename="validaciones-gojo.pdf"',
      },
    })

    const pdf = await new HttpValidatedRoutinesReportRepository().exportPdf({
      validatorId: 6,
      sortBy: 'date',
      sortOrder: 'desc',
      page: 1,
      limit: 100,
    })

    expect(get).toHaveBeenCalledWith('/validators/6/routines', {
      params: {
        sortBy: 'date',
        sortOrder: 'desc',
        page: 1,
        limit: 100,
        format: 'pdf',
      },
      responseType: 'blob',
    })
    expect(pdf).toEqual({ content, fileName: 'validaciones-gojo.pdf' })
  })

  it('usa un nombre de archivo de reserva si CORS no expone Content-Disposition', async () => {
    const content = new Blob(['pdf'])
    get.mockResolvedValueOnce({ data: content, headers: {} })

    const pdf = await new HttpValidatedRoutinesReportRepository().exportPdf({
      validatorId: 6,
    })

    expect(pdf.fileName).toBe('reporte-validaciones-validador-6.pdf')
  })

  it('propaga el mensaje de error del API al cargar el reporte', async () => {
    get.mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { error: { message: 'No tienes permiso de consultar las rutinas validadas por este revisor.' } } },
    })

    await expect(
      new HttpValidatedRoutinesReportRepository().getReport({ validatorId: 99 }),
    ).rejects.toThrow(
      'No tienes permiso de consultar las rutinas validadas por este revisor.',
    )
  })

  it('usa los mensajes de reserva si el error no trae detalle', async () => {
    get.mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: {} },
    })
    await expect(
      new HttpValidatedRoutinesReportRepository().getReport({ validatorId: 6 }),
    ).rejects.toThrow('No se pudo cargar el reporte de validaciones.')

    get.mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: {} },
    })
    await expect(
      new HttpValidatedRoutinesReportRepository().exportPdf({ validatorId: 6 }),
    ).rejects.toThrow('No se pudo exportar el reporte a PDF.')
  })
})
