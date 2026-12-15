import type { ManualRoutineBlock, ManualRoutineInput, RoutineRepository } from '../../../application/ports/RoutineRepository'
import type { RoutineStructure, RoutineStructureBlock, RoutineSummary } from '../../../domain/entities/Routine'
import { AUTH_SESSION_KEY } from '../auth/LocalStorageSessionRepository'

/**
 * Marca de las rutinas del mock que pertenecen al usuario con sesión activa.
 *
 * Al listarlas se sustituye por el id y el nombre reales de la sesión, de modo
 * que “Tú” y el total de clientes funcionen con cualquier cuenta demo.
 */
const OWN_CREATOR = 0

/**
 * Rutinas de demostración alineadas con el panel y el banco de ejercicios mock.
 * Las pendientes y rechazadas no tienen clientes asignados.
 */
const ROUTINES: RoutineSummary[] = [
  {
    id: 1,
    name: 'Fuerza · Tren superior',
    date: '2026-12-09T00:00:00.000Z',
    idCreator: OWN_CREATOR,
    creatorName: '',
    programNames: ['Hipertrofia inicial'],
    assignedClientsCount: 0,
    validationStatus: 'Aprobada',
  },
  {
    id: 2,
    name: 'Movilidad y flexibilidad',
    date: '2026-12-08T00:00:00.000Z',
    idCreator: 2,
    creatorName: 'María González',
    programNames: ['Movilidad y Bienestar'],
    assignedClientsCount: 2,
    validationStatus: 'Aprobada',
  },
  {
    id: 3,
    name: 'Resistencia cardiovascular',
    date: '2026-11-12T00:00:00.000Z',
    idCreator: OWN_CREATOR,
    creatorName: '',
    programNames: ['Resistencia general'],
    assignedClientsCount: 0,
    validationStatus: 'Rechazada',
    validationObservations: 'Incluir más ejercicios de movilidad de cadera antes de volver a presentarla.',
  },
  {
    id: 4,
    name: 'Fuerza · Tren inferior',
    date: '2026-12-09T00:00:00.000Z',
    idCreator: 3,
    creatorName: 'Carlos Pérez',
    programNames: ['Hipertrofia inicial'],
    assignedClientsCount: 0,
    validationStatus: 'Pendiente',
  },
  {
    id: 5,
    name: 'Resistencia inicial',
    date: '2026-12-07T00:00:00.000Z',
    idCreator: 4,
    creatorName: 'Ana Rodríguez',
    programNames: ['Resistencia general'],
    assignedClientsCount: 2,
    validationStatus: 'Aprobada',
  },
  {
    id: 6,
    name: 'Potencia y velocidad',
    date: '2026-11-28T00:00:00.000Z',
    idCreator: OWN_CREATOR,
    creatorName: '',
    programNames: ['Preparación deportiva'],
    assignedClientsCount: 4,
    validationStatus: 'Aprobada',
  },
  {
    id: 7,
    name: 'Empuje y tracción',
    date: '2026-12-06T00:00:00.000Z',
    idCreator: 3,
    creatorName: 'Carlos Pérez',
    programNames: ['Hipertrofia inicial'],
    assignedClientsCount: 1,
    validationStatus: 'Aprobada',
  },
  {
    id: 8,
    name: 'Circuito metabólico',
    date: '2026-12-05T00:00:00.000Z',
    idCreator: 4,
    creatorName: 'Ana Rodríguez',
    programNames: ['Resistencia general'],
    assignedClientsCount: 3,
    validationStatus: 'Aprobada',
  },
  {
    id: 9,
    name: 'Movilidad de cadera',
    date: '2026-12-04T00:00:00.000Z',
    idCreator: OWN_CREATOR,
    creatorName: '',
    programNames: ['Movilidad y Bienestar'],
    assignedClientsCount: 0,
    validationStatus: 'Aprobada',
  },
]

/** Estructuras de demostración con bloques planos y anidados. */
const STRUCTURES: Record<number, RoutineStructure> = {
  1: {
    hasStructure: true,
    blocks: [
      {
        type: 'Calentamiento',
        order: 1,
        duration: 300,
        repetitions: null,
        rest: null,
        exercises: [
          { exerciseId: 3, exerciseName: 'Plancha', order: 1, sets: 2, repetitions: null, time: 30, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Serie',
        order: 2,
        duration: null,
        repetitions: null,
        rest: 60,
        exercises: [
          { exerciseId: 2, exerciseName: 'Flexiones', order: 1, sets: 4, repetitions: 10, time: null, intensity: 'Alto' },
        ],
        blocks: [],
      },
      {
        type: 'Circuito',
        order: 3,
        duration: null,
        repetitions: 3,
        rest: 90,
        exercises: [
          { exerciseId: 2, exerciseName: 'Flexiones', order: 1, sets: 3, repetitions: 12, time: null, intensity: 'Medio' },
        ],
        blocks: [
          {
            type: 'Serie',
            order: 1,
            duration: null,
            repetitions: null,
            rest: 45,
            exercises: [
              { exerciseId: 1, exerciseName: 'Sentadilla', order: 1, sets: 3, repetitions: 15, time: null, intensity: 'Medio' },
            ],
            blocks: [],
          },
        ],
      },
    ],
  },
  2: {
    hasStructure: true,
    blocks: [
      {
        type: 'Calentamiento',
        order: 1,
        duration: 240,
        repetitions: null,
        rest: null,
        exercises: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', order: 1, sets: null, repetitions: null, time: 120, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Serie',
        order: 2,
        duration: null,
        repetitions: 2,
        rest: 30,
        exercises: [
          { exerciseId: 5, exerciseName: 'Estiramiento de isquiotibiales', order: 1, sets: 3, repetitions: null, time: 45, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Descanso',
        order: 3,
        duration: 120,
        repetitions: null,
        rest: null,
        exercises: [],
        blocks: [],
      },
    ],
  },
  3: {
    hasStructure: true,
    blocks: [
      {
        type: 'Calentamiento',
        order: 1,
        duration: 300,
        repetitions: null,
        rest: null,
        exercises: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', order: 1, sets: null, repetitions: null, time: 180, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Circuito',
        order: 2,
        duration: null,
        repetitions: 4,
        rest: 60,
        exercises: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', order: 1, sets: null, repetitions: null, time: 240, intensity: 'Medio' },
          { exerciseId: 1, exerciseName: 'Sentadilla', order: 2, sets: 3, repetitions: 20, time: null, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Descanso',
        order: 3,
        duration: 180,
        repetitions: null,
        rest: null,
        exercises: [],
        blocks: [],
      },
    ],
  },
  4: {
    hasStructure: true,
    blocks: [
      {
        type: 'Calentamiento',
        order: 1,
        duration: 300,
        repetitions: null,
        rest: null,
        exercises: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', order: 1, sets: null, repetitions: null, time: 120, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Serie',
        order: 2,
        duration: null,
        repetitions: null,
        rest: 90,
        exercises: [
          { exerciseId: 1, exerciseName: 'Sentadilla', order: 1, sets: 4, repetitions: 12, time: null, intensity: 'Alto' },
          { exerciseId: 3, exerciseName: 'Plancha', order: 2, sets: 3, repetitions: null, time: 40, intensity: 'Medio' },
        ],
        blocks: [],
      },
      {
        type: 'Descanso',
        order: 3,
        duration: 120,
        repetitions: null,
        rest: null,
        exercises: [],
        blocks: [],
      },
    ],
  },
  5: {
    hasStructure: true,
    blocks: [
      {
        type: 'Calentamiento',
        order: 1,
        duration: 240,
        repetitions: null,
        rest: null,
        exercises: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', order: 1, sets: null, repetitions: null, time: 120, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Circuito',
        order: 2,
        duration: null,
        repetitions: 3,
        rest: 60,
        exercises: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', order: 1, sets: null, repetitions: null, time: 300, intensity: 'Medio' },
          { exerciseId: 3, exerciseName: 'Plancha', order: 2, sets: 2, repetitions: null, time: 30, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Descanso',
        order: 3,
        duration: 120,
        repetitions: null,
        rest: null,
        exercises: [],
        blocks: [],
      },
    ],
  },
  6: {
    hasStructure: true,
    blocks: [
      {
        type: 'Calentamiento',
        order: 1,
        duration: 360,
        repetitions: null,
        rest: null,
        exercises: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', order: 1, sets: null, repetitions: null, time: 180, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Circuito',
        order: 2,
        duration: null,
        repetitions: 4,
        rest: 90,
        exercises: [
          { exerciseId: 1, exerciseName: 'Sentadilla', order: 1, sets: 4, repetitions: 6, time: null, intensity: 'Alto' },
          { exerciseId: 2, exerciseName: 'Flexiones', order: 2, sets: 3, repetitions: 10, time: null, intensity: 'Alto' },
        ],
        blocks: [
          {
            type: 'Serie',
            order: 1,
            duration: null,
            repetitions: null,
            rest: 60,
            exercises: [
              { exerciseId: 3, exerciseName: 'Plancha', order: 1, sets: 3, repetitions: null, time: 45, intensity: 'Alto' },
            ],
            blocks: [],
          },
        ],
      },
      {
        type: 'Descanso',
        order: 3,
        duration: 180,
        repetitions: null,
        rest: null,
        exercises: [],
        blocks: [],
      },
    ],
  },
  7: {
    hasStructure: true,
    blocks: [
      {
        type: 'Calentamiento',
        order: 1,
        duration: 240,
        repetitions: null,
        rest: null,
        exercises: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', order: 1, sets: null, repetitions: null, time: 120, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Serie',
        order: 2,
        duration: null,
        repetitions: null,
        rest: 75,
        exercises: [
          { exerciseId: 2, exerciseName: 'Flexiones', order: 1, sets: 4, repetitions: 10, time: null, intensity: 'Alto' },
          { exerciseId: 3, exerciseName: 'Plancha', order: 2, sets: 3, repetitions: null, time: 40, intensity: 'Medio' },
        ],
        blocks: [],
      },
      {
        type: 'Descanso',
        order: 3,
        duration: 120,
        repetitions: null,
        rest: null,
        exercises: [],
        blocks: [],
      },
    ],
  },
  8: {
    hasStructure: true,
    blocks: [
      {
        type: 'Calentamiento',
        order: 1,
        duration: 300,
        repetitions: null,
        rest: null,
        exercises: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', order: 1, sets: null, repetitions: null, time: 180, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Circuito',
        order: 2,
        duration: null,
        repetitions: 3,
        rest: 60,
        exercises: [
          { exerciseId: 1, exerciseName: 'Sentadilla', order: 1, sets: 3, repetitions: 15, time: null, intensity: 'Medio' },
          { exerciseId: 2, exerciseName: 'Flexiones', order: 2, sets: 3, repetitions: 12, time: null, intensity: 'Medio' },
          { exerciseId: 3, exerciseName: 'Plancha', order: 3, sets: 3, repetitions: null, time: 30, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Descanso',
        order: 3,
        duration: 120,
        repetitions: null,
        rest: null,
        exercises: [],
        blocks: [],
      },
    ],
  },
  9: {
    hasStructure: true,
    blocks: [
      {
        type: 'Calentamiento',
        order: 1,
        duration: 180,
        repetitions: null,
        rest: null,
        exercises: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', order: 1, sets: null, repetitions: null, time: 120, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Serie',
        order: 2,
        duration: null,
        repetitions: 2,
        rest: 30,
        exercises: [
          { exerciseId: 5, exerciseName: 'Estiramiento de isquiotibiales', order: 1, sets: 3, repetitions: null, time: 45, intensity: 'Bajo' },
        ],
        blocks: [],
      },
      {
        type: 'Descanso',
        order: 3,
        duration: 90,
        repetitions: null,
        rest: null,
        exercises: [],
        blocks: [],
      },
    ],
  },
}

const MOCK_PROGRAM_NAMES: Record<number, string> = {
  1: 'Hipertrofia inicial',
  2: 'Resistencia general',
  3: 'Movilidad y Bienestar',
  4: 'Preparación deportiva',
}

function toMockStructureBlock(block: ManualRoutineBlock): RoutineStructureBlock {
  return {
    type: block.type,
    order: block.order,
    duration: block.duration,
    repetitions: block.repetitions,
    rest: block.rest,
    exercises: block.exercises.map((exercise) => ({
      exerciseId: exercise.exerciseId,
      exerciseName: null,
      order: exercise.order,
      sets: exercise.sets,
      repetitions: exercise.repetitions,
      time: exercise.time,
      intensity: 'Medio',
    })),
    blocks: block.blocks.map(toMockStructureBlock),
  }
}

function saveMockRoutineStructure(routineId: number, input: ManualRoutineInput): void {
  STRUCTURES[routineId] = {
    hasStructure: true,
    blocks: input.structure.blocks.map(toMockStructureBlock),
  }
}

/**
 * Persiste una rutina generada en el mock y devuelve su id.
 *
 * Se guarda con su estructura completa para que el listado y el editor
 * manual funcionen igual que con una rutina generada por el backend.
 */
export function saveGeneratedMockRoutine(
  name: string,
  programNames: string[],
  blocks: RoutineStructureBlock[],
): number {
  const newId = Math.max(...ROUTINES.map((routine) => routine.id), 0) + 1
  ROUTINES.unshift({
    id: newId,
    name,
    date: new Date().toISOString(),
    idCreator: OWN_CREATOR,
    creatorName: '',
    programNames,
    assignedClientsCount: 0,
    validationStatus: 'Pendiente',
  })
  STRUCTURES[newId] = { hasStructure: true, blocks }
  return newId
}

/** Proporciona rutinas y estructuras de demostración sin backend. */
export class MockRoutineRepository implements RoutineRepository {
  async getAll(): Promise<RoutineSummary[]> {
    const sessionUser = this.currentUser()

    return ROUTINES.map((routine) =>
      routine.idCreator === OWN_CREATOR && sessionUser
        ? { ...routine, idCreator: sessionUser.idUser, creatorName: sessionUser.name }
        : routine,
    )
  }

  /** Usuario guardado por el login mock; las rutinas propias se le atribuyen. */
  private currentUser(): { idUser: number; name: string } | null {
    try {
      const session = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) ?? 'null') as {
        user?: { idUser: number; name: string }
      } | null

      return session?.user ?? null
    } catch {
      return null
    }
  }

  async getStructure(routineId: number): Promise<RoutineStructure> {
    return STRUCTURES[routineId] ?? { blocks: [], hasStructure: false }
  }

  async createManualRoutine(input: ManualRoutineInput): Promise<number> {
    const sessionUser = this.currentUser()
    const newId = Math.max(...ROUTINES.map((r) => r.id), 0) + 1
    const newRoutine: RoutineSummary = {
      id: newId,
      name: input.name,
      date: new Date().toISOString(),
      idCreator: sessionUser?.idUser ?? 1,
      creatorName: sessionUser?.name ?? 'Entrenador',
      programNames: input.programIds
        .map((id) => MOCK_PROGRAM_NAMES[id])
        .filter((name): name is string => Boolean(name)),
      assignedClientsCount: 0,
      validationStatus: 'Pendiente',
    }
    ROUTINES.unshift(newRoutine)
    saveMockRoutineStructure(newId, input)
    return newId
  }

  async updateManualRoutine(
    routineId: number,
    input: ManualRoutineInput,
  ): Promise<void> {
    const routine = ROUTINES.find((r) => r.id === routineId)
    if (routine) {
      routine.name = input.name
      routine.programNames = input.programIds
        .map((id) => MOCK_PROGRAM_NAMES[id])
        .filter((name): name is string => Boolean(name))
      routine.validationStatus = 'Pendiente'
      saveMockRoutineStructure(routineId, input)
    }
  }

  async delete(routineId: number): Promise<void> {
    const index = ROUTINES.findIndex((r) => r.id === routineId)
    if (index !== -1) {
      ROUTINES.splice(index, 1)
      delete STRUCTURES[routineId]
    }
  }
}
