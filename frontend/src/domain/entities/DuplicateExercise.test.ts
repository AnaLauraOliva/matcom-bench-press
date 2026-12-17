import { describe, expect, it } from 'vitest'

import type { Exercise } from './Exercise'
import { describeDuplicateMatch, findDuplicateExerciseGroups } from './DuplicateExercise'

function exercise(id: number, name: string, description: string): Exercise {
  return {
    id,
    name,
    description,
    types: ['Fuerza'],
    intensity: 'Medio',
    muscleGroups: [{ id: 1, name: 'Pecho' }],
  }
}

describe('findDuplicateExerciseGroups', () => {
  it('agrupa nombres equivalentes aunque difieran en tildes, mayúsculas o espacios', () => {
    const groups = findDuplicateExerciseGroups([
      exercise(1, 'Sentadilla', 'Descripción original'),
      exercise(2, ' sentadilla ', 'Otra descripción'),
    ])

    expect(groups).toHaveLength(1)
    expect(groups[0].exercises.map((item) => item.id)).toEqual([1, 2])
    expect(groups[0].matchedBy).toBe('name')
  })

  it('agrupa descripciones repetidas aunque los nombres sean distintos', () => {
    const description = 'Empuja con barra sobre el banco inclinado'
    const groups = findDuplicateExerciseGroups([
      exercise(1, 'Press inclinado', description),
      exercise(3, 'Press banca inclinado', description),
    ])

    expect(groups).toHaveLength(1)
    expect(groups[0].matchedBy).toBe('description')
    expect(groups[0].exercises.map((item) => item.id)).toEqual([1, 3])
  })

  it('une en un solo grupo coincidencias transitivas por nombre y descripción', () => {
    const groups = findDuplicateExerciseGroups([
      exercise(1, 'Dominadas', 'Descripción A'),
      exercise(2, 'Dominadas', 'Descripción B'),
      exercise(3, 'Dominadas asistidas', 'Descripción B'),
    ])

    expect(groups).toHaveLength(1)
    expect(groups[0].exercises.map((item) => item.id)).toEqual([1, 2, 3])
  })

  it('no agrupa ejercicios distintos', () => {
    expect(
      findDuplicateExerciseGroups([
        exercise(1, 'Sentadilla', 'Flexiona rodillas'),
        exercise(2, 'Plancha', 'Mantén el core estable'),
      ]),
    ).toEqual([])
  })

  it('describe el motivo de la duplicidad', () => {
    expect(describeDuplicateMatch('name')).toBe('Mismo nombre')
    expect(describeDuplicateMatch('description')).toBe('Misma descripción')
    expect(describeDuplicateMatch('name-and-description')).toBe(
      'Mismo nombre y descripción',
    )
  })
})
