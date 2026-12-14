import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import NumberField from './NumberField'

afterEach(cleanup)

describe('NumberField', () => {
  it('respeta los límites personalizados al incrementar', () => {
    const onChange = vi.fn()
    render(<NumberField value="300" onChange={onChange} min={0} max={9999} />)

    fireEvent.click(screen.getByRole('button', { name: 'Incrementar valor' }))

    expect(onChange).toHaveBeenLastCalledWith('301')
  })

  it('deshabilita el decremento al llegar al mínimo', () => {
    render(<NumberField value="0" onChange={vi.fn()} min={0} />)

    expect(screen.getByRole('button', { name: 'Decrementar valor' })).toBeDisabled()
  })
})
