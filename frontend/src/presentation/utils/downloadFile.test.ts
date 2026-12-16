import { afterEach, describe, expect, it, vi } from 'vitest'

import { downloadBlob } from './downloadFile'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('downloadBlob', () => {
  it('pulsa un enlace temporal con el Blob y revoca el URL al terminar', () => {
    const createObjectURL = vi
      .fn()
      .mockReturnValue('blob:reporte-rutinas')
    const revokeObjectURL = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectURL,
      configurable: true,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectURL,
      configurable: true,
    })

    let clickedHref = ''
    let clickedDownload = ''
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        clickedHref = this.getAttribute('href') ?? ''
        clickedDownload = this.download
      })

    const blob = new Blob(['pdf'], { type: 'application/pdf' })
    downloadBlob(blob, 'reporte.pdf')

    expect(createObjectURL).toHaveBeenCalledWith(blob)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(clickedHref).toBe('blob:reporte-rutinas')
    expect(clickedDownload).toBe('reporte.pdf')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:reporte-rutinas')
    expect(document.querySelectorAll('a')).toHaveLength(0)
  })
})
