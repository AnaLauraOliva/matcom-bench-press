import { describe, expect, it } from 'vitest'

import type { RoutineStructureBlock } from '../../../../domain/entities/Routine'
import {
  collectExerciseIds,
  newEditableBlock,
  parseNullableInt,
  toBackendBlock,
  toEditableBlock,
  type EditableBlock,
} from './routineEditorModel'

describe('routineEditorModel', () => {
  it('convierte valores numéricos opcionales y descarta los inválidos', () => {
    expect(parseNullableInt(' 12 ')).toBe(12)
    expect(parseNullableInt('')).toBeNull()
    expect(parseNullableInt('abc')).toBeNull()
    expect(parseNullableInt('Infinity')).toBeNull()
  })

  it('convierte bloques anidados a la forma del backend y numera por nivel', () => {
    const root: EditableBlock = {
      id: 'root',
      type: 'Serie',
      duration: '30',
      repetitions: '',
      rest: '0',
      exercises: [
        { id: 'e1', exerciseId: 2, sets: '3', repetitions: '10', time: '' },
        { id: 'e2', exerciseId: 1, sets: '', repetitions: '', time: '45' },
      ],
      blocks: [
        {
          id: 'child',
          type: 'Calentamiento',
          duration: '',
          repetitions: '',
          rest: '15',
          exercises: [
            { id: 'e3', exerciseId: 2, sets: '1', repetitions: '', time: '30' },
          ],
          blocks: [],
        },
      ],
    }

    expect(toBackendBlock(root, 0)).toEqual({
      type: 'Serie',
      order: 1,
      duration: 30,
      repetitions: null,
      rest: 0,
      exercises: [
        {
          exerciseId: 2,
          order: 1,
          sets: 3,
          repetitions: 10,
          time: null,
        },
        {
          exerciseId: 1,
          order: 2,
          sets: null,
          repetitions: null,
          time: 45,
        },
      ],
      blocks: [
        {
          type: 'Calentamiento',
          order: 1,
          duration: null,
          repetitions: null,
          rest: 15,
          exercises: [
            {
              exerciseId: 2,
              order: 1,
              sets: 1,
              repetitions: null,
              time: 30,
            },
          ],
          blocks: [],
        },
      ],
    })
  })

  it('recolecta ids de ejercicio únicos en todos los niveles', () => {
    const blocks: EditableBlock[] = [
      {
        ...newEditableBlock('Serie'),
        exercises: [
          { id: 'e1', exerciseId: 2, sets: '', repetitions: '', time: '' },
          { id: 'e2', exerciseId: 1, sets: '', repetitions: '', time: '' },
        ],
        blocks: [
          {
            ...newEditableBlock('Circuito'),
            exercises: [
              { id: 'e3', exerciseId: 2, sets: '', repetitions: '', time: '' },
              { id: 'e4', exerciseId: 3, sets: '', repetitions: '', time: '' },
            ],
          },
        ],
      },
    ]

    expect(collectExerciseIds(blocks)).toEqual([2, 1, 3])
  })

  it('convierte un bloque de estructura a editable conservando datos y anidamiento', () => {
    const block: RoutineStructureBlock = {
      type: 'Serie',
      order: 1,
      duration: 30,
      repetitions: null,
      rest: null,
      exercises: [
        {
          exerciseId: 1,
          exerciseName: 'Press',
          order: 1,
          sets: 3,
          repetitions: null,
          time: null,
          intensity: 'Alto',
        },
      ],
      blocks: [
        {
          type: 'Calentamiento',
          order: 1,
          duration: null,
          repetitions: null,
          rest: 15,
          exercises: [],
          blocks: [],
        },
      ],
    }

    const editable = toEditableBlock(block)

    expect(editable).toMatchObject({
      type: 'Serie',
      duration: '30',
      repetitions: '',
      rest: '',
      exercises: [{ exerciseId: 1, sets: '3', repetitions: '', time: '' }],
      blocks: [{ type: 'Calentamiento', duration: '', rest: '15' }],
    })
    expect(editable.id.length).toBeGreaterThan(0)
    expect(editable.exercises[0].id.length).toBeGreaterThan(0)
    expect(editable.blocks[0].id.length).toBeGreaterThan(0)
  })

  it('crea bloques editables vacíos del tipo indicado', () => {
    expect(newEditableBlock('Descanso')).toMatchObject({
      type: 'Descanso',
      duration: '',
      repetitions: '',
      rest: '',
      exercises: [],
      blocks: [],
    })
  })
})
