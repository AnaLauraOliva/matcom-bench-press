import type { ClientRepository } from '../../../application/ports/ClientRepository'
import type {
  ClientProfile,
  UpdateClientProfileInput,
} from '../../../domain/entities/ClientProfile'
import type {
  AbandonedExerciseMetric,
  AvailableProgramRoutine,
  ClientProgressReport,
  ClientRoutine,
  ClientRoutineAssignmentRequest,
  ExerciseAbandonmentReport,
  LogWorkoutSessionInput,
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
  TrainerOption,
  WorkoutSession,
} from '../../../domain/entities/ClientTraining'
import type { GymProgram } from '../../../domain/entities/ClientProfile'
import type { Location } from '../../../domain/entities/Location'
import type { ProgramEnrollmentRequest } from '../../../domain/entities/ClientProfile'
import { buildProgressReportFromSessions } from './progressReportBuilder'

const MOCK_LOCATIONS: Location[] = [
  { idLocation: 1, name: 'Sede Centro' },
  { idLocation: 2, name: 'Sede Este' },
]

/** Nombre de los programas demo, para filtrar el reporte por programa. */
const MOCK_PROGRAM_NAMES: Record<number, string> = {
  1: 'Hipertrofia inicial',
  2: 'Resistencia general',
  3: 'Movilidad y Bienestar',
}

const MOCK_GYM_PROGRAMS: GymProgram[] = [
  {
    programId: 1,
    name: 'Hipertrofia inicial',
    objective: 'Aumentar fuerza y masa muscular con progresión gradual',
    description: 'Programa de fuerza progresiva para principiantes.',
    active: true,
    routineCount: 2,
    enrolledClientsCount: 10,
  },
  {
    programId: 2,
    name: 'Resistencia general',
    objective: 'Mejorar capacidad cardiovascular y resistencia muscular',
    description: 'Trabajo de base aeróbica y resistencia muscular.',
    active: true,
    routineCount: 2,
    enrolledClientsCount: 8,
  },
  {
    programId: 3,
    name: 'Movilidad y Bienestar',
    objective: 'Mejorar flexibilidad y postura',
    description: 'Sesiones suaves de estiramiento y movilidad articular.',
    active: true,
    routineCount: 1,
    enrolledClientsCount: 5,
  },
]

/** Rutinas aprobadas que el cliente aún no tiene asignadas. */
const MOCK_AVAILABLE_ROUTINES: AvailableProgramRoutine[] = [
  { id: 4, name: 'Movilidad inicial', programId: 3, programName: 'Movilidad y Bienestar' },
  { id: 5, name: 'Fuerza avanzada', programId: 1, programName: 'Hipertrofia inicial' },
  { id: 6, name: 'Resistencia intermedia', programId: 2, programName: 'Resistencia general' },
]

/** Top RF-28 demo: ejercicios del cliente sin ejecución en el último mes. */
const MOCK_ABANDONED_EXERCISES: (AbandonedExerciseMetric & {
  programId: number
})[] = [
  {
    rank: 1,
    exerciseId: 1,
    name: 'Press de banca',
    creator: { name: 'Satoru Gojo' },
    programs: [{ name: MOCK_PROGRAM_NAMES[1] }],
    programId: 1,
    assignedClients: 5,
    abandonedClients: 3,
    abandonmentRate: 60,
  },
  {
    rank: 2,
    exerciseId: 2,
    name: 'Sentadilla',
    creator: { name: 'Satoru Gojo' },
    programs: [{ name: MOCK_PROGRAM_NAMES[1] }],
    programId: 1,
    assignedClients: 4,
    abandonedClients: 1,
    abandonmentRate: 25,
  },
  {
    rank: 3,
    exerciseId: 4,
    name: 'Caminata rápida',
    creator: { name: 'Anthony Stark' },
    programs: [{ name: MOCK_PROGRAM_NAMES[2] }],
    programId: 2,
    assignedClients: 6,
    abandonedClients: 2,
    abandonmentRate: 33,
  },
]

const MOCK_TRAINERS_BY_ROUTINE: Record<number, TrainerOption[]> = {
  1: [
    {
      trainerId: 6,
      name: 'Satoru Gojo',
      specialty: 'Fuerza e hipertrofia',
      isHeadTrainer: true,
    },
    {
      trainerId: 7,
      name: 'Anthony Stark',
      specialty: 'Acondicionamiento físico',
      isHeadTrainer: false,
    },
  ],
  2: [
    {
      trainerId: 7,
      name: 'Anthony Stark',
      specialty: 'Acondicionamiento físico',
      isHeadTrainer: false,
    },
  ],
}

/**
 * Repositorio en memoria alineado con los datos del seed del backend.
 * Se activa únicamente cuando `VITE_USE_MOCK === 'true'`.
 */
export class MockClientRepository implements ClientRepository {
  private profile: ClientProfile = {
    idUser: 9,
    name: 'Light Yagami',
    email: 'light.client@gym.test',
    phone: '55501019',
    age: 23,
    gender: 'MASCULINO',
    location: MOCK_LOCATIONS[0],
    active: true,
    registerDate: '2026-10-01',
    enrolledPrograms: [
      {
        programId: 1,
        programName: 'Hipertrofia inicial',
        programObjective:
          'Aumentar fuerza y masa muscular con progresión gradual',
        programActive: true,
        state: 'Activo',
        registrationDate: '2026-10-01',
      },
      {
        programId: 2,
        programName: 'Resistencia general',
        programObjective:
          'Mejorar capacidad cardiovascular y resistencia muscular',
        programActive: true,
        state: 'Activo',
        registrationDate: '2026-10-10',
      },
    ],
  }

  private routineAssignmentRequests: ClientRoutineAssignmentRequest[] = []

  private enrollmentRequests: ProgramEnrollmentRequest[] = [
    {
      id: 201,
      clientId: 9,
      clientName: 'Light Yagami',
      programId: 3,
      programName: 'Movilidad y Bienestar',
      date: '2026-10-15',
      type: 'ASIGNAR',
    },
  ]

  private routines: ClientRoutine[] = [
    {
      id: 1,
      name: 'Fuerza cuerpo completo',
      date: '2026-10-12',
      idCreator: 6,
      creatorName: 'Satoru Gojo',
      creatorSpecialty: 'Fuerza e hipertrofia',
      programNames: ['Hipertrofia inicial', 'Resistencia general'],
      validationStatus: 'Aprobada',
      hasStructure: true,
      assignmentState: 'Activo',
      isActive: true,
      blocks: [
        {
          type: 'Calentamiento',
          order: 1,
          duration: 10,
          repetitions: null,
          rest: null,
          exercises: [
            {
              exerciseId: 7,
              exerciseName: 'Plancha Abdominal',
              order: 1,
              sets: 2,
              repetitions: null,
              time: 30,
              intensity: 'Medio',
            },
          ],
          blocks: [],
        },
        {
          type: 'Serie',
          order: 2,
          duration: null,
          repetitions: null,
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
            {
              exerciseId: 2,
              exerciseName: 'Sentadilla',
              order: 2,
              sets: 4,
              repetitions: 8,
              time: null,
              intensity: 'Alto',
            },
          ],
          blocks: [],
        },
        {
          type: 'Descanso',
          order: 3,
          duration: 3,
          repetitions: null,
          rest: null,
          exercises: [],
          blocks: [],
        },
        {
          type: 'Circuito',
          order: 4,
          duration: null,
          repetitions: 4,
          rest: null,
          exercises: [],
          blocks: [
            {
              type: 'Circuito',
              order: 1,
              duration: null,
              repetitions: 3,
              rest: 1,
              exercises: [
                {
                  exerciseId: 3,
                  exerciseName: 'Remo con mancuerna',
                  order: 1,
                  sets: 3,
                  repetitions: 12,
                  time: null,
                  intensity: 'Medio',
                },
                {
                  exerciseId: 4,
                  exerciseName: 'Curl de bíceps',
                  order: 2,
                  sets: 3,
                  repetitions: 12,
                  time: null,
                  intensity: 'Bajo',
                },
              ],
              blocks: [],
            },
          ],
        },
      ],
    },
    {
      id: 2,
      name: 'Resistencia básica',
      date: '2026-10-13',
      idCreator: 7,
      creatorName: 'Anthony Stark',
      creatorSpecialty: 'Acondicionamiento físico',
      programNames: ['Resistencia general'],
      validationStatus: 'Aprobada',
      hasStructure: true,
      assignmentState: 'Inactivo',
      isActive: false,
      blocks: [
        {
          type: 'Calentamiento',
          order: 1,
          duration: 5,
          repetitions: null,
          rest: null,
          exercises: [
            {
              exerciseId: 5,
              exerciseName: 'Caminata rápida',
              order: 1,
              sets: null,
              repetitions: null,
              time: 5,
              intensity: 'Bajo',
            },
          ],
          blocks: [],
        },
        {
          type: 'Circuito',
          order: 2,
          duration: null,
          repetitions: 3,
          rest: 1,
          exercises: [
            {
              exerciseId: 6,
              exerciseName: 'Bicicleta estática',
              order: 1,
              sets: null,
              repetitions: null,
              time: 10,
              intensity: 'Medio',
            },
            {
              exerciseId: 7,
              exerciseName: 'Plancha Abdominal',
              order: 2,
              sets: null,
              repetitions: null,
              time: 40,
              intensity: 'Medio',
            },
          ],
          blocks: [],
        },
      ],
    },
  ]

  private sessions: WorkoutSession[] = [
    {
      id: 1,
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      programName: 'Hipertrofia inicial',
      executedAt: '2026-10-19',
      durationMinutes: 80,
      completionRate: 100,
      overallNotes: 'Sesión completa; plancha abdominal sostenida un minuto.',
      exerciseResults: [
        { exerciseId: 7, exerciseName: 'Plancha Abdominal', intensity: 'Medio', completed: true },
        { exerciseId: 1, exerciseName: 'Press de banca', intensity: 'Alto', completed: true },
        { exerciseId: 2, exerciseName: 'Sentadilla', intensity: 'Alto', completed: true },
        { exerciseId: 3, exerciseName: 'Remo con mancuerna', intensity: 'Medio', completed: true },
        { exerciseId: 4, exerciseName: 'Curl de bíceps', intensity: 'Bajo', completed: true },
      ],
    },
    {
      id: 2,
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      programName: 'Hipertrofia inicial',
      executedAt: '2026-10-17',
      durationMinutes: 70,
      completionRate: 80,
      overallNotes: 'Buena ejecución general; faltó la última serie de sentadilla.',
      exerciseResults: [
        { exerciseId: 7, exerciseName: 'Plancha Abdominal', intensity: 'Medio', completed: true },
        { exerciseId: 1, exerciseName: 'Press de banca', intensity: 'Alto', completed: true },
        { exerciseId: 2, exerciseName: 'Sentadilla', intensity: 'Alto', completed: false },
        { exerciseId: 3, exerciseName: 'Remo con mancuerna', intensity: 'Medio', completed: true },
        { exerciseId: 4, exerciseName: 'Curl de bíceps', intensity: 'Bajo', completed: true },
      ],
    },
    {
      id: 3,
      routineId: 2,
      routineName: 'Resistencia básica',
      programName: 'Resistencia general',
      executedAt: '2026-10-15',
      durationMinutes: 50,
      completionRate: 100,
      overallNotes: 'Ritmo constante durante todo el circuito.',
      exerciseResults: [
        { exerciseId: 5, exerciseName: 'Caminata rápida', intensity: 'Bajo', completed: true },
        { exerciseId: 6, exerciseName: 'Bicicleta estática', intensity: 'Medio', completed: true },
        { exerciseId: 7, exerciseName: 'Plancha Abdominal', intensity: 'Medio', completed: true },
      ],
    },
  ]

  /**
   * Sesiones de demostración de otros clientes, para que el reporte del
   * entrenador no devuelva siempre las del cliente con sesión mock.
   */
  private static readonly SESSIONS_BY_CLIENT: Record<number, WorkoutSession[]> = {
    15: [
      {
        id: 4,
        routineId: 7,
        routineName: 'Empuje y tracción',
        programName: 'Hipertrofia inicial',
        executedAt: '2026-12-10',
        durationMinutes: 55,
        completionRate: 100,
        overallNotes: 'Control estable en todos los ejercicios.',
        exerciseResults: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', intensity: 'Bajo', completed: true },
          { exerciseId: 2, exerciseName: 'Flexiones', intensity: 'Alto', completed: true },
          { exerciseId: 3, exerciseName: 'Plancha', intensity: 'Medio', completed: true },
        ],
      },
      {
        id: 5,
        routineId: 1,
        routineName: 'Fuerza · Tren superior',
        programName: 'Hipertrofia inicial',
        executedAt: '2026-12-03',
        durationMinutes: 60,
        completionRate: 67,
        overallNotes: 'Faltó completar la última serie de flexiones.',
        exerciseResults: [
          { exerciseId: 3, exerciseName: 'Plancha', intensity: 'Bajo', completed: true },
          { exerciseId: 2, exerciseName: 'Flexiones', intensity: 'Alto', completed: false },
          { exerciseId: 1, exerciseName: 'Sentadilla', intensity: 'Medio', completed: true },
        ],
      },
    ],
    16: [
      {
        id: 6,
        routineId: 8,
        routineName: 'Circuito metabólico',
        programName: 'Resistencia general',
        executedAt: '2026-12-08',
        durationMinutes: 45,
        completionRate: 100,
        overallNotes: 'Buen ritmo durante todo el circuito.',
        exerciseResults: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', intensity: 'Bajo', completed: true },
          { exerciseId: 1, exerciseName: 'Sentadilla', intensity: 'Medio', completed: true },
          { exerciseId: 2, exerciseName: 'Flexiones', intensity: 'Medio', completed: true },
          { exerciseId: 3, exerciseName: 'Plancha', intensity: 'Bajo', completed: true },
        ],
      },
    ],
    17: [
      {
        id: 7,
        routineId: 9,
        routineName: 'Movilidad de cadera',
        programName: 'Movilidad y Bienestar',
        executedAt: '2026-12-06',
        durationMinutes: 30,
        completionRate: 50,
        overallNotes: 'Solo completó el calentamiento.',
        exerciseResults: [
          { exerciseId: 4, exerciseName: 'Caminata rápida', intensity: 'Bajo', completed: true },
          { exerciseId: 5, exerciseName: 'Estiramiento de isquiotibiales', intensity: 'Bajo', completed: false },
        ],
      },
    ],
  }

  private adjustmentRequests: RoutineAdjustmentRequest[] = [
    {
      id: 1,
      clientId: 9,
      clientName: 'Light Yagami',
      trainerId: 6,
      trainerName: 'Satoru Gojo',
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      reason: 'Aumentar el peso en press de banca y sentadilla',
      result: 'Mantener cargas actuales antes de incrementar intensidad',
      state: 'Rechazado',
      date: '2026-10-16',
      resolvedAt: '2026-10-17',
    },
  ]

  async getProfileById(idUser: number): Promise<ClientProfile> {
    return {
      ...this.profile,
      idUser: idUser || this.profile.idUser,
      location: { ...this.profile.location },
      enrolledPrograms: this.profile.enrolledPrograms.map((p) => ({ ...p })),
    }
  }

  async updateProfile(
    _idUser: number,
    input: UpdateClientProfileInput,
  ): Promise<ClientProfile> {
    const location =
      MOCK_LOCATIONS.find((item) => item.idLocation === input.idLocation) ??
      this.profile.location

    this.profile = {
      ...this.profile,
      name: input.name,
      phone: input.phone,
      age: input.age,
      location,
    }

    return this.getProfileById(this.profile.idUser)
  }

  async deactivateAccount(): Promise<void> {
    this.profile = { ...this.profile, active: false }
  }

  async getRoutines(): Promise<ClientRoutine[]> {
    return this.routines.map((routine) => ({ ...routine }))
  }

  async getEligibleTrainersForRoutine(
    routineId: number,
  ): Promise<TrainerOption[]> {
    return (MOCK_TRAINERS_BY_ROUTINE[routineId] ?? MOCK_TRAINERS_BY_ROUTINE[1]).map(
      (trainer) => ({ ...trainer }),
    )
  }

  async getAdjustmentRequests(): Promise<RoutineAdjustmentRequest[]> {
    return [...this.adjustmentRequests]
  }

  async requestRoutineAdjustment(
    input: RequestRoutineAdjustmentInput,
  ): Promise<RoutineAdjustmentRequest> {
    const hasOpen = this.adjustmentRequests.some(
      (item) =>
        item.routineId === input.routineId &&
        (item.state === 'Pendiente' || item.state === 'En revisión'),
    )
    if (hasOpen) {
      throw new Error(
        `Ya existe una solicitud de ajuste abierta para la rutina ${input.routineId}.`,
      )
    }

    const routine = this.routines.find((item) => item.id === input.routineId)
    if (routine && !routine.isActive) {
      throw new Error(
        `La rutina ${routine.id} no está asignada en estado Activo para solicitar un ajuste.`,
      )
    }

    const eligible = await this.getEligibleTrainersForRoutine(input.routineId)
    const trainer = eligible.find((item) => item.trainerId === input.trainerId)

    if (!routine || !trainer) {
      throw new Error('Rutina o entrenador no elegibles para el ajuste.')
    }

    const created: RoutineAdjustmentRequest = {
      id: Math.max(0, ...this.adjustmentRequests.map((item) => item.id)) + 1,
      clientId: this.profile.idUser,
      clientName: this.profile.name,
      trainerId: trainer.trainerId,
      trainerName: trainer.name,
      routineId: routine.id,
      routineName: routine.name,
      reason: input.reason ?? null,
      result: null,
      state: 'Pendiente',
      date: new Date().toISOString().slice(0, 10),
      resolvedAt: null,
    }

    this.adjustmentRequests = [created, ...this.adjustmentRequests]
    return created
  }

  async cancelAdjustmentRequest(
    requestId: number,
  ): Promise<RoutineAdjustmentRequest> {
    const index = this.adjustmentRequests.findIndex(
      (item) => item.id === requestId,
    )
    if (index < 0) {
      throw new Error(`No existe la solicitud de ajuste con id ${requestId}.`)
    }

    const current = this.adjustmentRequests[index]
    if (current.state !== 'Pendiente' && current.state !== 'En revisión') {
      throw new Error('Solo se pueden cancelar solicitudes abiertas.')
    }

    const updated: RoutineAdjustmentRequest = {
      ...current,
      state: 'Cancelada',
    }
    this.adjustmentRequests = this.adjustmentRequests.map((item) =>
      item.id === requestId ? updated : item,
    )
    return updated
  }

  async getSessions(): Promise<WorkoutSession[]> {
    return [...this.sessions].sort((a, b) =>
      b.executedAt.localeCompare(a.executedAt),
    )
  }

  async logSession(
    _idUser: number,
    input: LogWorkoutSessionInput,
  ): Promise<WorkoutSession> {
    const routine = this.routines.find((item) => item.id === input.routineId)
    if (!routine) {
      throw new Error('La rutina seleccionada no existe.')
    }
    if (!routine.isActive) {
      throw new Error(
        `La rutina ${routine.id} no está asignada en estado Activo para registrar una sesión.`,
      )
    }

    const completedCount = input.exerciseResults.filter(
      (item) => item.completed,
    ).length
    const completionRate = Math.round(
      (completedCount / input.exerciseResults.length) * 100,
    )

    const session: WorkoutSession = {
      id: Math.max(0, ...this.sessions.map((item) => item.id)) + 1,
      routineId: routine.id,
      routineName: routine.name,
      programName: routine.programNames[0] ?? 'Programa asignado',
      executedAt: new Date().toISOString().slice(0, 10),
      durationMinutes: input.durationMinutes,
      completionRate,
      overallNotes: input.overallNotes,
      exerciseResults: input.exerciseResults,
    }

    this.sessions = [session, ...this.sessions]
    return session
  }

  async getProgressReport(
    idUser: number,
    programId?: number,
    routineId?: number,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<ClientProgressReport> {
    const sessions = (
      idUser === this.profile.idUser
        ? this.sessions
        : (MockClientRepository.SESSIONS_BY_CLIENT[idUser] ?? [])
    ).filter(
      (session) =>
        (!dateFrom || session.executedAt >= dateFrom) &&
        (!dateTo || session.executedAt <= dateTo),
    )
    const programName = programId
      ? this.profile.enrolledPrograms.find((item) => item.programId === programId)
          ?.programName ?? MOCK_PROGRAM_NAMES[programId]
      : undefined

    return buildProgressReportFromSessions(sessions, programName, routineId)
  }

  async getGymPrograms(): Promise<GymProgram[]> {
    return MOCK_GYM_PROGRAMS.map((program) => ({ ...program }))
  }

  async getEnrollmentRequests(): Promise<ProgramEnrollmentRequest[]> {
    return this.enrollmentRequests.map((request) => ({ ...request }))
  }

  async getAvailableRoutinesForProgram(
    programId: number,
  ): Promise<AvailableProgramRoutine[]> {
    return MOCK_AVAILABLE_ROUTINES.filter(
      (routine) => routine.programId === programId,
    ).map((routine) => ({ ...routine }))
  }

  async getRoutineAssignmentRequests(): Promise<ClientRoutineAssignmentRequest[]> {
    return this.routineAssignmentRequests.map((request) => ({ ...request }))
  }

  async requestProgramEnrollment(
    clientId: number,
    programId: number,
  ): Promise<ProgramEnrollmentRequest> {
    const program = MOCK_GYM_PROGRAMS.find((item) => item.programId === programId)
    if (!program || !program.active) {
      throw new Error('El programa seleccionado no está disponible.')
    }
    if (
      this.profile.enrolledPrograms.some((item) => item.programId === programId)
    ) {
      throw new Error('Ya estás inscrito en este programa.')
    }
    return this.createEnrollmentRequest(clientId, programId, program.name, 'ASIGNAR')
  }

  async requestProgramStateChange(
    clientId: number,
    programId: number,
    state: 'Activo' | 'Inactivo',
  ): Promise<ProgramEnrollmentRequest> {
    const enrollment = this.profile.enrolledPrograms.find(
      (item) => item.programId === programId,
    )
    if (!enrollment) {
      throw new Error('No estás inscrito en este programa.')
    }
    const type = state === 'Activo' ? 'REASIGNAR' : 'DESASIGNAR'
    return this.createEnrollmentRequest(
      clientId,
      programId,
      enrollment.programName,
      type,
    )
  }

  async cancelEnrollmentRequest(requestId: number): Promise<void> {
    const exists = this.enrollmentRequests.some(
      (request) => request.id === requestId,
    )
    if (!exists) {
      throw new Error('La solicitud de inscripción no existe.')
    }
    this.enrollmentRequests = this.enrollmentRequests.filter(
      (request) => request.id !== requestId,
    )
  }

  /** Crea una solicitud pendiente respetando la unicidad por cliente-programa. */
  private createEnrollmentRequest(
    clientId: number,
    programId: number,
    programName: string,
    type: ProgramEnrollmentRequest['type'],
  ): ProgramEnrollmentRequest {
    if (
      this.enrollmentRequests.some(
        (request) =>
          request.clientId === clientId &&
          request.programId === programId,
      )
    ) {
      throw new Error('Ya existe una solicitud pendiente para este programa.')
    }

    const request: ProgramEnrollmentRequest = {
      id: Math.max(0, ...this.enrollmentRequests.map((item) => item.id)) + 1,
      clientId,
      clientName: this.profile.name,
      programId,
      programName,
      date: new Date().toISOString().slice(0, 10),
      type,
    }
    this.enrollmentRequests = [...this.enrollmentRequests, request]
    return { ...request }
  }

  async requestRoutineAssignment(
    clientId: number,
    routineId: number,
  ): Promise<ClientRoutineAssignmentRequest> {
    const routine = MOCK_AVAILABLE_ROUTINES.find(
      (item) => item.id === routineId,
    )
    if (!routine) {
      throw new Error('La rutina seleccionada no está disponible.')
    }
    if (
      this.routineAssignmentRequests.some(
        (request) =>
          request.clientId === clientId && request.routineId === routineId,
      )
    ) {
      throw new Error('Ya existe una solicitud pendiente para esta rutina.')
    }

    const request: ClientRoutineAssignmentRequest = {
      id: Math.max(0, ...this.routineAssignmentRequests.map((item) => item.id)) + 1,
      clientId,
      clientName: this.profile.name,
      routineId,
      routineName: routine.name,
      date: new Date().toISOString().slice(0, 10),
      type: 'ASIGNAR',
    }
    this.routineAssignmentRequests = [...this.routineAssignmentRequests, request]
    return { ...request }
  }

  async cancelRoutineAssignmentRequest(requestId: number): Promise<void> {
    const exists = this.routineAssignmentRequests.some(
      (request) => request.id === requestId,
    )
    if (!exists) {
      throw new Error('La solicitud de asignación no existe.')
    }
    this.routineAssignmentRequests = this.routineAssignmentRequests.filter(
      (request) => request.id !== requestId,
    )
  }

  async getExerciseAbandonmentReport(
    programId?: number,
  ): Promise<ExerciseAbandonmentReport> {
    const exercises = MOCK_ABANDONED_EXERCISES.filter(
      (exercise) => programId === undefined || exercise.programId === programId,
    ).map((exercise) => ({
      rank: exercise.rank,
      exerciseId: exercise.exerciseId,
      name: exercise.name,
      creator: { name: exercise.creator.name },
      programs: exercise.programs.map((program) => ({ name: program.name })),
      assignedClients: exercise.assignedClients,
      abandonedClients: exercise.abandonedClients,
      abandonmentRate: exercise.abandonmentRate,
    }))
    const assignments = exercises.reduce(
      (total, exercise) => total + exercise.assignedClients,
      0,
    )
    const abandoned = exercises.reduce(
      (total, exercise) => total + exercise.abandonedClients,
      0,
    )

    return {
      period: { cutoffDate: '2026-11-15' },
      summary: {
        abandonmentRate:
          assignments > 0 ? Math.round((abandoned / assignments) * 100) : 0,
      },
      exercises,
    }
  }
}