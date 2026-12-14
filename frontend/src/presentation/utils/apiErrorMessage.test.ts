import { describe, expect, it } from 'vitest'

import { getApiErrorMessage } from './apiErrorMessage'

const FALLBACK = 'No se pudo registrar la decisión. Inténtalo de nuevo.'

describe('mensaje de error del API', () => {
  it('muestra el mensaje devuelto por el backend', () => {
    const error = {
      isAxiosError: true,
      response: { data: { error: { message: 'La rutina 7 ya fue validada.' } } },
    }

    expect(getApiErrorMessage(error, FALLBACK)).toBe('La rutina 7 ya fue validada.')
  })

  it('añade el detalle de los campos inválidos', () => {
    const error = {
      isAxiosError: true,
      response: {
        data: {
          error: {
            message: 'Los datos enviados no son válidos.',
            details: [
              { field: 'structure.blocks.0.exercises.0.sets', message: 'Too small' },
            ],
          },
        },
      },
    }

    expect(getApiErrorMessage(error, FALLBACK)).toBe(
      'Los datos enviados no son válidos. structure.blocks.0.exercises.0.sets: Too small',
    )
  })

  it('usa el mensaje de un error local y un texto de reserva como último recurso', () => {
    expect(getApiErrorMessage(new Error('Las observaciones son obligatorias.'), FALLBACK)).toBe(
      'Las observaciones son obligatorias.',
    )
    expect(getApiErrorMessage(null, FALLBACK)).toBe(FALLBACK)
  })
})
