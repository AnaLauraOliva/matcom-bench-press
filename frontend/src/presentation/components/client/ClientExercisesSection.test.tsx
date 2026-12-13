import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Exercise, MuscleGroup } from '../../../domain/entities/Exercise'
import ClientExercisesSection from './ClientExercisesSection'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const GROUPS: MuscleGroup[] = [
  { id: 1, name: 'Pectorales' },
  { id: 6, name: 'Cuádriceps' },
]

const EXERCISES: Exercise[] = [
  {
    id: 1,
    name: 'Press de banca',
    description: 'Empuje horizontal con barra en banco plano.',
    types: ['Fuerza'],
    intensity: 'Alto',
    muscleGroups: [GROUPS[0]],
  },
  {
    id: 2,
    name: 'Caminata rápida',
    description: 'Desplazamiento aeróbico continuo a ritmo sostenido.',
    types: ['Cardio'],
    intensity: 'Bajo',
    muscleGroups: [GROUPS[1]],
  },
]

describe('ClientExercisesSection', () => {
  it('filtra ejercicios por búsqueda, tipo, intensidad y grupo muscular', () => {
    render(
      <ClientExercisesSection exercises={EXERCISES} muscleGroups={GROUPS} />,
    )

    expect(screen.getByText('2 ejercicios encontrados')).toBeInTheDocument()

    // Filtrar por tipo Cardio.
    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar por tipo de ejercicio' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Cardio' }))
    expect(screen.getByText('Caminata rápida')).toBeInTheDocument()
    expect(screen.queryByText('Press de banca')).not.toBeInTheDocument()

    // Volver a todos los tipos y filtrar por grupo muscular Pectorales.
    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar por tipo de ejercicio' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Todos los tipos' }))

    fireEvent.click(
      screen.getByRole('button', { name: 'Filtrar por grupo muscular' }),
    )
    fireEvent.click(screen.getByRole('option', { name: 'Pectorales' }))
    expect(screen.getByText('Press de banca')).toBeInTheDocument()
    expect(screen.queryByText('Caminata rápida')).not.toBeInTheDocument()

    // Búsqueda sin coincidencias.
    fireEvent.change(
      screen.getByLabelText('Buscar en el banco de ejercicios'),
      { target: { value: 'inexistente' } },
    )
    expect(
      screen.getByText(/No hay ejercicios que coincidan/i),
    ).toBeInTheDocument()
  })

  it('ordena columnas, abre la descripción del ejercicio y exporta a PDF', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {})

    render(
      <ClientExercisesSection exercises={EXERCISES} muscleGroups={GROUPS} />,
    )

    // Ordenar por intensidad ascendente (Bajo antes que Alto).
    fireEvent.click(screen.getByRole('button', { name: /Intensidad/i }))
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows[0]).toHaveTextContent('Caminata rápida')
    expect(rows[1]).toHaveTextContent('Press de banca')

    // Leer descripción.
    const readButtons = screen.getAllByRole('button', {
      name: /Leer descripción/i,
    })
    fireEvent.click(readButtons[0])
    expect(
      screen.getByText('Desplazamiento aeróbico continuo a ritmo sostenido.'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))

    // Exportar a PDF.
    fireEvent.click(screen.getByRole('button', { name: /Exportar a PDF/i }))
    expect(printSpy).toHaveBeenCalledTimes(1)
  })
})