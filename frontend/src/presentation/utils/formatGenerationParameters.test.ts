import { describe, expect, it } from 'vitest'

import { formatGenerationParameters } from './formatGenerationParameters'

describe('formatGenerationParameters', () => {
  it('convierte fracciones 0..1 a porcentajes', () => {
    expect(
      formatGenerationParameters({ strength: 0.8, cardio: 0.2, flexibility: 0 }),
    ).toEqual({ strength: '80%', cardio: '20%', flexibility: '0%' })
  })

  it('trata el límite 1 como 100% y conserva porcentajes directos', () => {
    expect(
      formatGenerationParameters({ strength: 1, cardio: 0, flexibility: 0 }),
    ).toEqual({ strength: '100%', cardio: '0%', flexibility: '0%' })
    expect(
      formatGenerationParameters({ strength: 40, cardio: 30, flexibility: 30 }),
    ).toEqual({ strength: '40%', cardio: '30%', flexibility: '30%' })
  })

  it('muestra 0% cuando los tres parámetros son cero', () => {
    expect(
      formatGenerationParameters({ strength: 0, cardio: 0, flexibility: 0 }),
    ).toEqual({ strength: '0%', cardio: '0%', flexibility: '0%' })
  })
})
