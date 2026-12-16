import type { GenerationParameters } from '../../domain/entities/GeneratedRoutinesReport'

/** Porcentajes legibles de los tres parámetros declarados. */
export type FormattedGenerationParameters = {
  strength: string
  cardio: string
  flexibility: string
}

/**
 * Formatea los parámetros de generación como porcentajes.
 *
 * El backend acepta proporciones (`0..1`) o porcentajes directos (`0..100`), así
 * que usa la misma regla que el formateador PDF: suma entre 0 y 1.05 indica
 * fracción.
 */
export function formatGenerationParameters(
  params: Pick<GenerationParameters, 'strength' | 'cardio' | 'flexibility'>,
): FormattedGenerationParameters {
  const sum = params.strength + params.flexibility + params.cardio
  const isFraction = sum > 0 && sum <= 1.05
  const toPercent = (value: number): string => {
    const scaled = isFraction ? value * 100 : value
    return `${Math.round(scaled * 100) / 100}%`
  }

  return {
    strength: toPercent(params.strength),
    cardio: toPercent(params.cardio),
    flexibility: toPercent(params.flexibility),
  }
}
