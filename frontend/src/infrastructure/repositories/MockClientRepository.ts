import type { ClientRepository } from '../../application/ports/ClientRepository'
import type {
  ClientProfile,
  GymProgram,
  ProgramEnrollmentRequest,
  UpdateClientProfileInput,
} from '../../domain/entities/ClientProfile'
import type {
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
} from '../../domain/entities/ClientTraining'
import type { Location } from '../../domain/entities/Location'
import { buildProgressReportFromSessions } from './clientMappers'

const MOCK_LOCATIONS: Location[] = [
  { idLocation: 1, name: 'Sede Centro' },
  { idLocation: 2, name: 'Sede Este' },
]

const MOCK_GYM_PROGRAMS: GymProgram[] = [
  {
    programId: 1,
    name: 'Hipertrofia inicial',
    objective: 'Aumentar fuerza y masa muscular con progresión gradual',
    description:
      'Programa orientado a principiantes que desean desarrollar su musculatura mediante ejercicios de fuerza básicos y progresión controlada.',
    active: true,
    routineCount: 2,
    enrolledClientsCount: 1,
  },
  {
    programId: 2,
    name: 'Resistencia general',
    objective: 'Mejorar capacidad cardiovascular y resistencia muscular',
    description:
      'Programa centrado en actividades aeróbicas continuas y ejercicios de tonificación para elevar la resistencia física general.',
    active: true,
    routineCount: 2,
    enrolledClientsCount: 2,
  },
  {
    programId: 3,
    name: 'Movilidad y Bienestar',
    objective: 'Mejorar movilidad articular y flexibilidad',
    description:
      'Programa basado en estiramientos y movilidad articular para prevenir lesiones y mejorar la postura.',
    active: true,
    routineCount: 1,
    enrolledClientsCount: 1,
  },
]

const MOCK_AVAILABLE_ROUTINES_BY_PROGRAM: Record<
  number,
  AvailableProgramRoutine[]
> = {
  1: [
    {
      id: 4,
      name: 'Hipertrofia · Tren inferior',
      date: '2026-12-09',
      creatorName: 'Satoru Gojo',
      programNames: ['Hipertrofia inicial'],
    },
  ],
  2: [
    {
      id: 5,
      name: 'Resistencia intervalo medio',
      date: '2026-12-07',
      creatorName: 'Anthony Stark',
      programNames: ['Resistencia general'],
    },
  ],
}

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

  private enrollmentRequests: ProgramEnrollmentRequest[] = []
  private routineAssignmentRequests: ClientRoutineAssignmentRequest[] = []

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
      assignmentState: 'Activo',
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
      assignmentState: 'Completado',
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

  async getGymPrograms(): Promise<GymProgram[]> {
    return MOCK_GYM_PROGRAMS.map((program) => ({ ...program }))
  }

  async getEnrollmentRequests(): Promise<ProgramEnrollmentRequest[]> {
    return [...this.enrollmentRequests]
  }

  async requestProgramEnrollment(
    clientId: number,
    programId: number,
  ): Promise<ProgramEnrollmentRequest> {
    if (this.enrollmentRequests.some((item) => item.programId === programId)) {
      throw new Error(
        `Ya tienes una solicitud pendiente para el programa ${programId}.`,
      )
    }
    const program = MOCK_GYM_PROGRAMS.find(
      (item) => item.programId === programId,
    )
    if (!program) throw new Error('El programa indicado no existe.')

    const created: ProgramEnrollmentRequest = {
      id: Math.max(0, ...this.enrollmentRequests.map((item) => item.id)) + 1,
      clientId,
      clientName: this.profile.name,
      programId,
      programName: program.name,
      date: new Date().toISOString().slice(0, 10),
      type: 'ASIGNAR',
    }
    this.enrollmentRequests = [created, ...this.enrollmentRequests]
    return created
  }

  async requestProgramStateChange(
    clientId: number,
    programId: number,
    state: 'Activo' | 'Inactivo',
  ): Promise<ProgramEnrollmentRequest> {
    if (this.enrollmentRequests.some((item) => item.programId === programId)) {
      throw new Error(
        `Ya tienes una solicitud pendiente para el programa ${programId}.`,
      )
    }
    const enrolled = this.profile.enrolledPrograms.find(
      (item) => item.programId === programId,
    )
    if (!enrolled) {
      throw new Error('No estás inscrito en ese programa.')
    }

    const created: ProgramEnrollmentRequest = {
      id: Math.max(0, ...this.enrollmentRequests.map((item) => item.id)) + 1,
      clientId,
      clientName: this.profile.name,
      programId,
      programName: enrolled.programName,
      date: new Date().toISOString().slice(0, 10),
      type: state === 'Activo' ? 'REASIGNAR' : 'DESASIGNAR',
    }
    this.enrollmentRequests = [created, ...this.enrollmentRequests]
    return created
  }

  async cancelEnrollmentRequest(requestId: number): Promise<void> {
    this.enrollmentRequests = this.enrollmentRequests.filter(
      (item) => item.id !== requestId,
    )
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
      email: input.email,
      phone: input.phone,
      age: input.age,
      gender: input.gender,
      location,
    }

    return this.getProfileById(this.profile.idUser)
  }

  async deactivateAccount(_idUser: number): Promise<void> {
    this.profile = { ...this.profile, active: false }
  }

  async getRoutines(): Promise<ClientRoutine[]> {
    return this.routines.map((routine) => ({ ...routine }))
  }

  async getAvailableRoutinesForProgram(
    programId: number,
  ): Promise<AvailableProgramRoutine[]> {
    return (MOCK_AVAILABLE_ROUTINES_BY_PROGRAM[programId] ?? []).map(
      (item) => ({ ...item }),
    )
  }

  async getRoutineAssignmentRequests(): Promise<ClientRoutineAssignmentRequest[]> {
    return [...this.routineAssignmentRequests]
  }

  async requestRoutineAssignment(
    clientId: number,
    routineId: number,
  ): Promise<ClientRoutineAssignmentRequest> {
    if (
      this.routineAssignmentRequests.some(
        (item) => item.routineId === routineId,
      )
    ) {
      throw new Error(
        `Ya existe una solicitud pendiente para la rutina ${routineId}.`,
      )
    }

    const available = Object.values(MOCK_AVAILABLE_ROUTINES_BY_PROGRAM)
      .flat()
      .find((item) => item.id === routineId)
    if (!available) {
      throw new Error('La rutina indicada no está disponible para solicitar.')
    }

    const created: ClientRoutineAssignmentRequest = {
      id:
        Math.max(
          0,
          ...this.routineAssignmentRequests.map((item) => item.id),
        ) + 1,
      clientId,
      clientName: this.profile.name,
      routineId,
      routineName: available.name,
      date: new Date().toISOString().slice(0, 10),
      type: 'ASIGNAR',
    }
    this.routineAssignmentRequests = [created, ...this.routineAssignmentRequests]
    return created
  }

  async cancelRoutineAssignmentRequest(requestId: number): Promise<void> {
    this.routineAssignmentRequests = this.routineAssignmentRequests.filter(
      (item) => item.id !== requestId,
    )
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

  async getSessions(_idUser: number): Promise<WorkoutSession[]> {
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
      executedAt: input.date ?? new Date().toISOString().slice(0, 10),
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
    const sessions =
      idUser === this.profile.idUser
        ? this.sessions
        : (MockClientRepository.SESSIONS_BY_CLIENT[idUser] ?? [])
    const programName = programId
      ? this.profile.enrolledPrograms.find((item) => item.programId === programId)
          ?.programName ?? MOCK_PROGRAM_NAMES[programId]
      : undefined

    return buildProgressReportFromSessions(
      this.sessions,
      programName,
      routineId,
      dateFrom,
      dateTo,
    )
  }

  async getExerciseAbandonmentReport(
    programId?: number,
  ): Promise<ExerciseAbandonmentReport> {
    const allItems = [
      {
        rank: 1,
        exerciseId: 2,
        name: 'Sentadilla',
        creator: { id: 6, name: 'Satoru Gojo' },
        programs: [{ id: 1, name: 'Hipertrofia inicial' }],
        assignedClients: 1,
        abandonedClients: 1,
        abandonmentRate: 100,
      },
      {
        rank: 2,
        exerciseId: 4,
        name: 'Curl de bíceps',
        creator: { id: 6, name: 'Satoru Gojo' },
        programs: [{ id: 1, name: 'Hipertrofia inicial' }],
        assignedClients: 1,
        abandonedClients: 0,
        abandonmentRate: 0,
      },
    ]

    const filtered = programId
      ? allItems.filter((item) =>
          item.programs.some((program) => program.id === programId),
        )
      : allItems

    return {
      generatedAt: '2026-12-14',
      period: { months: 1, cutoffDate: '2026-11-14' },
      summary: {
        exercisesAnalyzed: filtered.length,
        assignments: filtered.length,
        abandonedAssignments: filtered.filter((i) => i.abandonedClients > 0)
          .length,
        abandonmentRate: filtered.length > 0 ? 50 : 0,
      },
      exercises: filtered.map((item, idx) => ({ ...item, rank: idx + 1 })),
    }
  }
}