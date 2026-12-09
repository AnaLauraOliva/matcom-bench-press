import { describe, expect, it } from 'vitest'

import type { MuscleGroup } from '../../domain/entities/Exercise'
import {
  mapExercise,
  mapMuscleGroup,
  mapProgram,
  type ApiExercise,
  type ApiProgram,
} from './httpMappers'

describe('mapeo del contrato de ejercicios', () => {
  const groups: MuscleGroup[] = [
    { id: 1, name: 'Pectorales' },
    { id: 2, name: 'Espalda' },
  ]

  it('mapea los campos devueltos por el backend', () => {
    const apiExercise: ApiExercise = {
      id: 11,
      name: 'Peso muerto',
      description: 'Levantamiento de barra desde el suelo',
      intensity: 'ALTA',
      types: ['FUERZA', 'CARDIO'],
      muscleGroupIds: [1, 2],
      date: '2026-12-06T00:00:00.000Z',
      creatorId: 5,
    }

    expect(mapExercise(apiExercise, groups)).toEqual({
      id: 11,
      name: 'Peso muerto',
      description: 'Levantamiento de barra desde el suelo',
      intensity: 'Alto',
      types: ['Fuerza', 'Cardio'],
      muscleGroups: groups,
    })
  })

  it('mapea los grupos musculares con el id del backend', () => {
    expect(mapMuscleGroup({ id: 3, name: 'Hombros' })).toEqual({
      id: 3,
      name: 'Hombros',
    })
  })
})

describe('mapeo del contrato de programas', () => {
  it('mapea los campos y permisos devueltos por el backend', () => {
    const apiProgram: ApiProgram = {
      programId: 2,
      name: 'Resistencia general',
      active: true,
      objective: 'Mejorar capacidad cardiovascular',
      description: 'Programa centrado en actividades aeróbicas continuas.',
      routineCount: 4,
      enrolledClientsCount: 7,
      permissions: { canGenerate: true, canValidate: false },
    }

    expect(mapProgram(apiProgram)).toEqual({
      id: 2,
      name: 'Resistencia general',
      active: true,
      objective: 'Mejorar capacidad cardiovascular',
      description: 'Programa centrado en actividades aeróbicas continuas.',
      enrolledClientsCount: 7,
      permissions: { canGenerate: true, canValidate: false },
    })
  })
})
