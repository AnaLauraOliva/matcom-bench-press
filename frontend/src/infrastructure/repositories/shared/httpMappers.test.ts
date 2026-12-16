import { describe, expect, it } from 'vitest'

import type { MuscleGroup } from '../../../domain/entities/Exercise'
import {
  mapAdjustmentRequest,
  mapExercise,
  mapMuscleGroup,
  mapProgram,
  mapRoutine,
  mapRoutineStructure,
  type ApiAdjustmentRequest,
  type ApiExercise,
  type ApiProgram,
  type ApiRoutineDetail,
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
  it('mapea los campos del programa y sus permisos', () => {
    const apiProgram: ApiProgram = {
      programId: 2,
      name: 'Resistencia general',
      active: true,
      objective: 'Mejorar capacidad cardiovascular',
      description: 'Programa centrado en actividades aeróbicas continuas.',
      routineCount: 4,
      enrolledClientsCount: 7,
      attends: true,
    }

    expect(mapProgram(apiProgram, { canGenerate: false, canValidate: true })).toEqual({
      id: 2,
      name: 'Resistencia general',
      active: true,
      objective: 'Mejorar capacidad cardiovascular',
      description: 'Programa centrado en actividades aeróbicas continuas.',
      enrolledClientsCount: 7,
      routineCount: 4,
      canGenerate: false,
      canValidate: true,
    })
    expect(mapProgram(apiProgram)).toMatchObject({ canGenerate: false, canValidate: false })
  })
})

describe('mapeo del contrato de rutinas', () => {
  const apiRoutine: ApiRoutineDetail = {
    id: 1,
    name: 'Fuerza cuerpo completo',
    date: '2026-12-09T00:00:00.000Z',
    idCreator: 6,
    creatorName: 'Satoru Gojo',
    programNames: ['Hipertrofia inicial'],
    assignedClientsCount: 2,
    validation: {
      status: 'Rechazada',
      observations: 'Ajustar el descanso entre series.',
    },
    blocks: [
      {
        type: 'Circuito',
        order: 1,
        duration: null,
        repetitions: 3,
        rest: 2,
        exercises: [
          {
            exerciseId: 1,
            exerciseName: 'Press de banca',
            order: 1,
            sets: 4,
            repetitions: 8,
            time: null,
            intensity: 'Alto',
          },
        ],
        blocks: [
          {
            type: 'Serie',
            order: 1,
            duration: null,
            repetitions: null,
            rest: 1,
            exercises: [],
            blocks: [],
          },
        ],
      },
    ],
    hasStructure: true,
    structureVersion: 1,
  }

  it('mapea el resumen de la rutina', () => {
    expect(mapRoutine(apiRoutine)).toEqual({
      id: 1,
      name: 'Fuerza cuerpo completo',
      date: '2026-12-09T00:00:00.000Z',
      idCreator: 6,
      creatorName: 'Satoru Gojo',
      programNames: ['Hipertrofia inicial'],
      assignedClientsCount: 2,
      validationStatus: 'Rechazada',
      validationObservations: 'Ajustar el descanso entre series.',
    })
  })

  it('conserva el flag force cuando el backend lo envía', () => {
    expect(mapRoutine({ ...apiRoutine, force: true }).force).toBe(true)
    expect(mapRoutine({ ...apiRoutine, force: false }).force).toBe(false)
  })

  it('mapea la estructura con bloques anidados', () => {
    expect(mapRoutineStructure(apiRoutine)).toEqual({
      hasStructure: true,
      blocks: [
        {
          type: 'Circuito',
          order: 1,
          duration: null,
          repetitions: 3,
          rest: 2,
          exercises: [
            {
              exerciseId: 1,
              exerciseName: 'Press de banca',
              order: 1,
              sets: 4,
              repetitions: 8,
              time: null,
              intensity: 'Alto',
            },
          ],
          blocks: [
            {
              type: 'Serie',
              order: 1,
              duration: null,
              repetitions: null,
              rest: 1,
              exercises: [],
              blocks: [],
            },
          ],
        },
      ],
    })
  })

  it('trata los bloques nulos como una estructura vacía', () => {
    expect(
      mapRoutineStructure({ ...apiRoutine, blocks: null, hasStructure: false }),
    ).toEqual({ blocks: [], hasStructure: false })
  })
})

describe('mapeo del contrato de solicitudes de ajuste', () => {
  it('mapea los campos que muestra el panel del entrenador', () => {
    const apiRequest: ApiAdjustmentRequest = {
      id: 2,
      clientId: 9,
      clientName: 'Light Yagami',
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      reason: 'Siento demasiada carga en el último circuito',
      state: 'En revisión',
      date: '2026-12-11T00:00:00.000Z',
    }

    expect(mapAdjustmentRequest(apiRequest)).toEqual({
      id: 2,
      clientId: 9,
      clientName: 'Light Yagami',
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      reason: 'Siento demasiada carga en el último circuito',
      state: 'En revisión',
      date: '2026-12-11T00:00:00.000Z',
    })
  })
})