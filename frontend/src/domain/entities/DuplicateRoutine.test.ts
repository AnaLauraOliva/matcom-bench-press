import { describe, expect, it } from 'vitest'

import {
  findDuplicateRoutineGroups,
  type DuplicateRoutineGroup,
} from './DuplicateRoutine'
import type {
  RoutineStructure,
  RoutineStructureBlock,
  RoutineSummary,
} from './Routine'

function routine(
  id: number,
  name: string,
  programNames: string[] = ['Hipertrofia'],
  force?: boolean,
): RoutineSummary {
  return {
    id,
    name,
    date: '2026-12-01',
    idCreator: 3,
    creatorName: 'Carlos Pérez',
    programNames,
    assignedClientsCount: 0,
    validationStatus: 'Aprobada',
    ...(force !== undefined ? { force } : {}),
  }
}

function block(exerciseIds: number[]): RoutineStructureBlock {
  return {
    type: 'Serie',
    order: 1,
    duration: null,
    repetitions: null,
    rest: null,
    exercises: exerciseIds.map((exerciseId, index) => ({
      exerciseId,
      exerciseName: null,
      order: index,
      sets: null,
      repetitions: null,
      time: null,
      intensity: 'Medio',
    })),
    blocks: [],
  }
}

function structure(blocks: RoutineStructureBlock[]): RoutineStructure {
  return { blocks, hasStructure: true }
}

describe('findDuplicateRoutineGroups', () => {
  it('agrupa rutinas iguales aunque difiera la grafía y el orden de programas y ejercicios', () => {
    const groups = findDuplicateRoutineGroups(
      [
        routine(1, 'Fuerza total', ['Hipertrofia', 'Resistencia']),
        routine(2, ' fuerza total ', ['Resistencia', 'Hipertrofia']),
      ],
      new Map([
        [1, structure([block([4, 9])])],
        [2, structure([block([9, 4])])],
      ]),
    )

    expect(groups).toHaveLength(1)
    expect(groups[0].routines.map((item) => item.id)).toEqual([1, 2])
    expect(groups[0].exerciseIds).toEqual([4, 9])
  })

  it('no agrupa rutinas con programas o ejercicios distintos', () => {
    const groups = findDuplicateRoutineGroups(
      [
        routine(1, 'Fuerza total', ['Hipertrofia']),
        routine(2, 'Fuerza total', ['Resistencia']),
        routine(3, 'Fuerza total', ['Hipertrofia']),
      ],
      new Map([
        [1, structure([block([4])])],
        [2, structure([block([4])])],
        [3, structure([block([7])])],
      ]),
    )

    expect(groups).toEqual([])
  })

  it('ignora rutinas sin estructura documental', () => {
    const groups = findDuplicateRoutineGroups(
      [routine(1, 'Movilidad'), routine(2, 'Movilidad')],
      new Map([[1, structure([block([3])])]]),
    )

    expect(groups).toEqual([])
  })

  it('excluye las rutinas marcadas como forzadas', () => {
    const onlyOneRegular = findDuplicateRoutineGroups(
      [
        routine(1, 'Fuerza total', ['Hipertrofia'], false),
        routine(2, 'Fuerza total', ['Hipertrofia'], true),
      ],
      new Map([
        [1, structure([block([4])])],
        [2, structure([block([4])])],
      ]),
    )
    expect(onlyOneRegular).toEqual([])

    const twoRegularAndOneForced = findDuplicateRoutineGroups(
      [
        routine(1, 'Fuerza total', ['Hipertrofia']),
        routine(2, 'Fuerza total', ['Hipertrofia']),
        routine(3, 'Fuerza total', ['Hipertrofia'], true),
      ],
      new Map([
        [1, structure([block([4])])],
        [2, structure([block([4])])],
        [3, structure([block([4])])],
      ]),
    )
    expect(twoRegularAndOneForced).toHaveLength(1)
    expect(twoRegularAndOneForced[0].routines.map((item) => item.id)).toEqual([
      1, 2,
    ])
  })

  it('incluye los ejercicios de bloques anidados en la comparación', () => {
    const nested: RoutineStructureBlock = {
      ...block([]),
      type: 'Circuito',
      blocks: [block([8])],
    }

    const groups = findDuplicateRoutineGroups(
      [routine(1, 'Circuito'), routine(2, 'Circuito')],
      new Map([
        [1, structure([nested])],
        [2, structure([block([8])])],
      ]),
    )

    expect(groups).toHaveLength(1)
    expect(groups[0].exerciseIds).toEqual([8])
  })

  it('ordena las rutinas del grupo por fecha descendente', () => {
    const newer = { ...routine(2, 'Fuerza total'), date: '2026-12-10' }
    const groups = findDuplicateRoutineGroups(
      [routine(1, 'Fuerza total'), newer],
      new Map([
        [1, structure([block([4])])],
        [2, structure([block([4])])],
      ]),
    )

    expect(groups[0].routines.map((item) => item.id)).toEqual([2, 1])
  })

  it('devuelve un tipo de grupo utilizable por la vista', () => {
    const groups: DuplicateRoutineGroup[] = findDuplicateRoutineGroups(
      [routine(1, 'A'), routine(2, 'A')],
      new Map([
        [1, structure([block([1])])],
        [2, structure([block([1])])],
      ]),
    )

    expect(groups[0].programNames).toEqual(['Hipertrofia'])
  })
})