import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import ExportPdfButton from './ExportPdfButton'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ExportPdfButton', () => {
  it('usa window.print() cuando no se pasa onExport', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {})

    render(<ExportPdfButton documentTitle="Mi-Reporte" />)

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    expect(printSpy).toHaveBeenCalledTimes(1)
  })

  it('ejecuta onExport y muestra el error si falla', async () => {
    const onExport = vi
      .fn()
      .mockRejectedValueOnce(new Error('No se pudo generar el PDF.'))
      .mockResolvedValueOnce(undefined)

    render(<ExportPdfButton onExport={onExport} />)

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo generar el PDF.',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Exportar a PDF' }))

    await waitFor(() => expect(onExport).toHaveBeenCalledTimes(2))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})