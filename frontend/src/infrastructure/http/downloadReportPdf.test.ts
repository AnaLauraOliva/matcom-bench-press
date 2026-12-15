import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('./apiClient', () => ({ default: { get } }))

import { downloadReportPdf } from './downloadReportPdf'

describe('downloadReportPdf', () => {
  const createObjectURL = vi.fn(() => 'blob:mock-url')
  const revokeObjectURL = vi.fn()
  const clickSpy = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(() => {})

  beforeEach(() => {
    get.mockReset()
    createObjectURL.mockClear()
    revokeObjectURL.mockClear()
    clickSpy.mockClear()
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('envía format=pdf sin parámetros vacíos y descarga con el nombre de respaldo', async () => {
    const pdfBlob = new Blob(['%PDF-1.4'], { type: 'application/pdf' })
    get.mockResolvedValue({ data: pdfBlob, headers: {} })

    let downloadedName = ''
    clickSpy.mockImplementation(function (this: HTMLAnchorElement) {
      downloadedName = this.download
    })

    await downloadReportPdf(
      '/report/routine',
      { programId: 1, dateFrom: '', dateTo: undefined },
      'MatCom-Rutinas-Generadas',
    )

    expect(get).toHaveBeenCalledWith('/report/routine', {
      params: { programId: 1, format: 'pdf' },
      responseType: 'blob',
    })
    expect(createObjectURL).toHaveBeenCalledWith(pdfBlob)
    expect(downloadedName).toBe('MatCom-Rutinas-Generadas.pdf')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })

  it('usa el nombre de Content-Disposition cuando el navegador tiene acceso a la cabecera', async () => {
    get.mockResolvedValue({
      data: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      headers: {
        'content-disposition': 'attachment; filename="validaciones-2026.pdf"',
      },
    })

    let downloadedName = ''
    clickSpy.mockImplementation(function (this: HTMLAnchorElement) {
      downloadedName = this.download
    })

    await downloadReportPdf('/validators/4/routines', {}, 'respaldo')

    expect(downloadedName).toBe('validaciones-2026.pdf')
  })

  it('extrae el mensaje de error del backend cuando llega dentro de un Blob', async () => {
    const errorBlob = new Blob(
      [
        JSON.stringify({
          error: {
            message: 'Los datos enviados no son válidos.',
            details: [{ field: 'dateFrom', message: 'Rango inválido' }],
          },
        }),
      ],
      { type: 'application/json' },
    )

    get.mockRejectedValue(
      Object.assign(new Error('Request failed'), {
        isAxiosError: true,
        response: { data: errorBlob },
      }),
    )

    await expect(
      downloadReportPdf('/report/progress', {}, 'progreso'),
    ).rejects.toThrow(
      'Los datos enviados no son válidos. dateFrom: Rango inválido',
    )
  })
})