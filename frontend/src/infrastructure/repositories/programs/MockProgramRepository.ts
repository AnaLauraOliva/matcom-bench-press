import type { ProgramRepository } from '../../../application/ports/ProgramRepository'
import type { MuscleGroup } from '../../../domain/entities/Exercise'
import type { TrainingProgramSummary } from '../../../domain/entities/TrainingProgram'

const PROGRAM_MUSCLE_GROUPS: Record<number, MuscleGroup[]> = {
  1: [
    { id: 1, name: 'Pecho' },
    { id: 2, name: 'Espalda' },
    { id: 7, name: 'Cuádriceps' },
  ],
  2: [
    { id: 7, name: 'Cuádriceps' },
    { id: 9, name: 'Glúteos' },
    { id: 10, name: 'Pantorrillas' },
  ],
  3: [
    { id: 2, name: 'Espalda' },
    { id: 3, name: 'Hombros' },
    { id: 8, name: 'Isquiotibiales' },
  ],
}

/** Devuelve programas de demostración, con permisos variados, sin backend. */
export class MockProgramRepository implements ProgramRepository {
  async getMuscleGroups(programId: number): Promise<MuscleGroup[]> {
    return (PROGRAM_MUSCLE_GROUPS[programId] ?? []).map((group) => ({ ...group }))
  }

  async getAll(): Promise<TrainingProgramSummary[]> {
    return [
      {
        id: 1,
        name: 'Hipertrofia inicial',
        active: true,
        objective: 'Aumentar fuerza y masa muscular con progresión gradual',
        description:
          'Programa orientado a principiantes que desean desarrollar su musculatura mediante ejercicios de fuerza básicos y una progresión de carga controlada.',
        enrolledClientsCount: 12,
        routineCount: 3,
        canGenerate: true,
        canValidate: true,
      },
      {
        id: 2,
        name: 'Resistencia general',
        active: true,
        objective: 'Mejorar capacidad cardiovascular y resistencia muscular',
        description:
          'Programa centrado en actividades aeróbicas continuas y ejercicios de tonificación para elevar la resistencia física general.',
        enrolledClientsCount: 7,
        routineCount: 3,
        canGenerate: false,
        canValidate: true,
      },
      {
        id: 3,
        name: 'Movilidad y Bienestar',
        active: true,
        objective: 'Mejorar movilidad articular y flexibilidad',
        description:
          'Programa basado en estiramientos y ejercicios de movilidad articular para mejorar la flexibilidad y prevenir lesiones.',
        enrolledClientsCount: 5,
        routineCount: 2,
        canGenerate: true,
        canValidate: true,
      },
      {
        id: 4,
        name: 'Preparación deportiva',
        active: false,
        objective: 'Preparar al cliente para una disciplina deportiva concreta',
        description:
          'Programa específico de rendimiento, con trabajo de fuerza, potencia y acondicionamiento orientado a competición.',
        enrolledClientsCount: 0,
        routineCount: 1,
        canGenerate: false,
        canValidate: false,
      },
    ]
  }
}
