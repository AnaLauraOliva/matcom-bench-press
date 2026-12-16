import type { ProgramRepository } from '../../../application/ports/ProgramRepository'
import type { MuscleGroup } from '../../../domain/entities/Exercise'
import type { ProgramEnrollmentRequest } from '../../../domain/entities/ClientProfile'
import type {
  AdminEnrollClientInput,
  CreateProgramInput,
  SetTrainerProgramPermissionsInput,
  TrainingProgramSummary,
  UpdateProgramInput,
} from '../../../domain/entities/TrainingProgram'

const INITIAL_MUSCLE_GROUPS: Record<number, MuscleGroup[]> = {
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
  4: [
    { id: 1, name: 'Pecho' },
    { id: 6, name: 'Abdomen' },
  ],
}

const INITIAL_PROGRAMS: TrainingProgramSummary[] = [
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

const INITIAL_REQUESTS: ProgramEnrollmentRequest[] = [
  {
    id: 1,
    clientId: 9,
    clientName: 'Light Yagami',
    programId: 3,
    programName: 'Movilidad y Bienestar',
    date: '2026-12-10',
    type: 'ASIGNAR',
  },
  {
    id: 2,
    clientId: 15,
    clientName: 'Sofía Herrera',
    programId: 2,
    programName: 'Resistencia general',
    date: '2026-12-12',
    type: 'REASIGNAR',
  },
]

/** Devuelve programas de demostración y gestiona su CRUD en memoria sin backend. */
export class MockProgramRepository implements ProgramRepository {
  private programs: TrainingProgramSummary[] = INITIAL_PROGRAMS.map((p) => ({ ...p }))
  private muscleGroupsByProgram: Record<number, MuscleGroup[]> = { ...INITIAL_MUSCLE_GROUPS }
  private requests: ProgramEnrollmentRequest[] = INITIAL_REQUESTS.map((r) => ({ ...r }))

  async getMuscleGroups(programId: number): Promise<MuscleGroup[]> {
    return (this.muscleGroupsByProgram[programId] ?? []).map((group) => ({ ...group }))
  }

  async getAll(): Promise<TrainingProgramSummary[]> {
    return this.programs.map((p) => ({ ...p }))
  }

  async createProgram(input: CreateProgramInput): Promise<TrainingProgramSummary> {
    const name = input.name.trim()
    if (this.programs.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      throw new Error(`Ya existe un programa de entrenamiento con el nombre "${name}".`)
    }

    const newId = Math.max(0, ...this.programs.map((p) => p.id)) + 1
    const created: TrainingProgramSummary = {
      id: newId,
      name,
      objective: input.objective.trim(),
      description: input.description.trim(),
      active: true,
      enrolledClientsCount: 0,
      routineCount: 0,
      canGenerate: false,
      canValidate: false,
    }

    this.programs = [...this.programs, created]
    this.muscleGroupsByProgram[newId] = input.muscleGroupIds.map((id) => ({
      id,
      name: `Grupo #${id}`,
    }))

    return { ...created }
  }

  async updateProgram(
    programId: number,
    input: UpdateProgramInput,
  ): Promise<TrainingProgramSummary> {
    const target = this.programs.find((p) => p.id === programId)
    if (!target) {
      throw new Error(`No existe el programa con id ${programId}.`)
    }

    if (
      input.name &&
      this.programs.some(
        (p) =>
          p.id !== programId &&
          p.name.toLowerCase() === input.name?.trim().toLowerCase(),
      )
    ) {
      throw new Error(`Ya existe un programa de entrenamiento con el nombre "${input.name.trim()}".`)
    }

    const updated: TrainingProgramSummary = {
      ...target,
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.objective !== undefined ? { objective: input.objective.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
    }

    if (input.muscleGroupIds) {
      this.muscleGroupsByProgram[programId] = input.muscleGroupIds.map((id) => ({
        id,
        name: `Grupo #${id}`,
      }))
    }

    this.programs = this.programs.map((p) => (p.id === programId ? updated : p))
    return { ...updated }
  }

  async setTrainerPermissions(
    input: SetTrainerProgramPermissionsInput,
  ): Promise<void> {
    const target = this.programs.find((p) => p.id === input.programId)
    if (!target) {
      throw new Error(`No existe el programa con id ${input.programId}.`)
    }
  }

  async enrollClient(input: AdminEnrollClientInput): Promise<void> {
    const target = this.programs.find((p) => p.id === input.programId)
    if (!target) {
      throw new Error(`No existe el programa con id ${input.programId}.`)
    }
    if (!target.active && input.state !== 'Inactivo') {
      throw new Error(`El programa con id ${input.programId} está inactivo.`)
    }

    // Se consume la solicitud si existía
    this.requests = this.requests.filter(
      (r) => !(r.clientId === input.clientId && r.programId === input.programId),
    )

    if (input.state === 'Activo' || input.state === undefined) {
      this.programs = this.programs.map((p) =>
        p.id === input.programId
          ? { ...p, enrolledClientsCount: p.enrolledClientsCount + 1 }
          : p,
      )
    }
  }

  async getEnrollmentRequests(): Promise<ProgramEnrollmentRequest[]> {
    return this.requests.map((r) => ({ ...r }))
  }

  async rejectEnrollmentRequest(requestId: number): Promise<void> {
    const exists = this.requests.some((r) => r.id === requestId)
    if (!exists) {
      throw new Error(`No existe la solicitud de inscripción con id ${requestId}.`)
    }
    this.requests = this.requests.filter((r) => r.id !== requestId)
  }
}