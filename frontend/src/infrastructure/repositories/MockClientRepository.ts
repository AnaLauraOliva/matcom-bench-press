import type { ClientRepository } from '../../application/ports/ClientRepository'
import type {
  ClientProfile,
  UpdateClientProfileInput,
} from '../../domain/entities/ClientProfile'
import type {
  ClientProgressReport,
  ClientRoutine,
  IntensityProgressMetric,
  LogWorkoutSessionInput,
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
  SessionProgressRow,
  TrainerOption,
  WorkoutSession,
} from '../../domain/entities/ClientTraining'
import type { IntensityLevel } from '../../domain/entities/Exercise'
import type { Location } from '../../domain/entities/Location'

const MOCK_LOCATIONS: Location[] = [
  { idLocation: 1, name: 'Sede Vedado' },
  { idLocation: 2, name: 'Sede Playa' },
  { idLocation: 3, name: 'Sede Centro Habana' },
]

const MOCK_TRAINERS: TrainerOption[] = [
  { id: 10, name: 'Carlos Pérez', specialty: 'Fuerza e hipertrofia' },
  { id: 11, name: 'María González', specialty: 'Movilidad y bienestar' },
  { id: 12, name: 'Ana Rodríguez', specialty: 'Resistencia metabólica' },
]

const INTENSITY_ORDER: IntensityLevel[] = ['Bajo', 'Medio', 'Alto']

/**
 * Repositorio en memoria para probar el panel del cliente sin backend.
 * Mantiene el estado durante la sesión del navegador para reflejar nuevas
 * sesiones, solicitudes de ajuste y actualizaciones del perfil.
 */
export class MockClientRepository implements ClientRepository {
  private profile: ClientProfile = {
    idUser: 101,
    name: 'Laura Martínez',
    email: 'laura.martinez@matcom.cu',
    phone: '55123456',
    age: 24,
    gender: 'FEMENINO',
    location: MOCK_LOCATIONS[0],
    active: true,
    registerDate: '2026-09-14',
    enrolledPrograms: [
      {
        id: 1,
        name: 'Acondicionamiento físico',
        objective: 'Mejorar fuerza base y capacidad aeróbica',
        enrolledAt: '2026-09-15',
        active: true,
      },
      {
        id: 2,
        name: 'Bienestar integral',
        objective: 'Movilidad articular y prevención de lesiones',
        enrolledAt: '2026-10-02',
        active: true,
      },
    ],
  }

  private routines: ClientRoutine[] = [
    {
      id: 10,
      name: 'Fuerza y Resistencia · Ciclo B',
      programId: 1,
      programName: 'Acondicionamiento físico',
      trainerId: 10,
      trainerName: 'Carlos Pérez',
      assignedAt: '2026-11-18',
      isActive: true,
      status: 'Aprobada',
      exercises: [
        {
          id: 5,
          name: 'Estiramiento de isquiotibiales',
          description: 'Elongación suave de la cadena posterior antes de la carga.',
          type: 'Flexibilidad',
          intensity: 'Bajo',
          muscleGroups: [{ id: 8, name: 'Isquiotibiales' }],
        },
        {
          id: 1,
          name: 'Sentadilla',
          description: 'Flexión controlada de rodillas y cadera manteniendo espalda neutra.',
          type: 'Fuerza',
          intensity: 'Bajo',
          muscleGroups: [
            { id: 7, name: 'Cuádriceps' },
            { id: 9, name: 'Glúteos' },
          ],
        },
        {
          id: 2,
          name: 'Flexiones',
          description: 'Empuje horizontal con peso corporal controlando el descenso.',
          type: 'Fuerza',
          intensity: 'Medio',
          muscleGroups: [
            { id: 1, name: 'Pecho' },
            { id: 5, name: 'Tríceps' },
            { id: 3, name: 'Hombros' },
          ],
        },
        {
          id: 3,
          name: 'Plancha',
          description: 'Sostén isométrico del core evitando caída lumbar.',
          type: 'Fuerza',
          intensity: 'Medio',
          muscleGroups: [{ id: 6, name: 'Abdomen' }],
        },
        {
          id: 4,
          name: 'Caminata rápida',
          description: 'Intervalo aeróbico de ritmo sostenido para elevar pulsaciones.',
          type: 'Cardio',
          intensity: 'Alto',
          muscleGroups: [
            { id: 7, name: 'Cuádriceps' },
            { id: 8, name: 'Isquiotibiales' },
          ],
        },
      ],
      blocks: [
        {
          id: 'blk-1',
          kind: 'CALIENTAMIENTO',
          title: 'Activación inicial',
          restSeconds: 30,
          notes: 'Mantener respiración fluida y rango cómodo.',
          exercises: [{ idExercise: 5, durationSeconds: 180 }],
        },
        {
          id: 'blk-2',
          kind: 'CIRCUITO',
          title: 'Circuito principal de fuerza',
          rounds: 3,
          restSeconds: 90,
          notes: 'Completar las sub-series antes de tomar el descanso del circuito.',
          exercises: [],
          subBlocks: [
            {
              id: 'blk-2-1',
              kind: 'SERIES',
              title: 'Bloque tren inferior y empuje',
              exercises: [
                { idExercise: 1, sets: 3, repetitions: 12, restSeconds: 45 },
                { idExercise: 2, sets: 3, repetitions: 10, restSeconds: 45 },
              ],
            },
            {
              id: 'blk-2-2',
              kind: 'SERIES',
              title: 'Estabilidad y bloque metabólico',
              exercises: [
                { idExercise: 3, sets: 3, durationSeconds: 40, restSeconds: 30 },
                { idExercise: 4, sets: 2, durationSeconds: 240, restSeconds: 60 },
              ],
            },
          ],
        },
        {
          id: 'blk-3',
          kind: 'DESCANSO',
          title: 'Vuelta a la calma',
          restSeconds: 180,
          notes: 'Hidratación y control de pulsaciones.',
          exercises: [],
        },
      ],
    },
    {
      id: 11,
      name: 'Movilidad y Core · Base',
      programId: 2,
      programName: 'Bienestar integral',
      trainerId: 11,
      trainerName: 'María González',
      assignedAt: '2026-10-25',
      isActive: false,
      status: 'Aprobada',
      exercises: [
        {
          id: 5,
          name: 'Estiramiento de isquiotibiales',
          description: 'Elongación progresiva sin rebotes.',
          type: 'Flexibilidad',
          intensity: 'Bajo',
          muscleGroups: [{ id: 8, name: 'Isquiotibiales' }],
        },
        {
          id: 3,
          name: 'Plancha',
          description: 'Estabilidad del tronco con activación abdominal.',
          type: 'Fuerza',
          intensity: 'Medio',
          muscleGroups: [{ id: 6, name: 'Abdomen' }],
        },
      ],
      blocks: [
        {
          id: 'blk-11-1',
          kind: 'SERIES',
          title: 'Secuencia postural',
          exercises: [
            { idExercise: 5, sets: 2, durationSeconds: 60, restSeconds: 20 },
            { idExercise: 3, sets: 3, durationSeconds: 35, restSeconds: 40 },
          ],
        },
      ],
    },
  ]

  private sessions: WorkoutSession[] = [
    {
      id: 1001,
      routineId: 10,
      routineName: 'Fuerza y Resistencia · Ciclo B',
      programId: 1,
      programName: 'Acondicionamiento físico',
      executedAt: '2026-11-28',
      durationMinutes: 46,
      completionRate: 100,
      overallNotes: 'Buena energía durante las 3 rondas del circuito.',
      exerciseResults: [
        { exerciseId: 5, exerciseName: 'Estiramiento de isquiotibiales', intensity: 'Bajo', completed: true, completedSets: 1 },
        { exerciseId: 1, exerciseName: 'Sentadilla', intensity: 'Bajo', completed: true, completedSets: 3 },
        { exerciseId: 2, exerciseName: 'Flexiones', intensity: 'Medio', completed: true, completedSets: 3 },
        { exerciseId: 3, exerciseName: 'Plancha', intensity: 'Medio', completed: true, completedSets: 3 },
        { exerciseId: 4, exerciseName: 'Caminata rápida', intensity: 'Alto', completed: true, completedSets: 2 },
      ],
    },
    {
      id: 1002,
      routineId: 10,
      routineName: 'Fuerza y Resistencia · Ciclo B',
      programId: 1,
      programName: 'Acondicionamiento físico',
      executedAt: '2026-11-25',
      durationMinutes: 39,
      completionRate: 80,
      overallNotes: 'Fatiga en el último intervalo de intensidad alta.',
      exerciseResults: [
        { exerciseId: 5, exerciseName: 'Estiramiento de isquiotibiales', intensity: 'Bajo', completed: true, completedSets: 1 },
        { exerciseId: 1, exerciseName: 'Sentadilla', intensity: 'Bajo', completed: true, completedSets: 3 },
        { exerciseId: 2, exerciseName: 'Flexiones', intensity: 'Medio', completed: true, completedSets: 3 },
        { exerciseId: 3, exerciseName: 'Plancha', intensity: 'Medio', completed: true, completedSets: 2 },
        { exerciseId: 4, exerciseName: 'Caminata rápida', intensity: 'Alto', completed: false, completedSets: 1 },
      ],
    },
    {
      id: 1003,
      routineId: 11,
      routineName: 'Movilidad y Core · Base',
      programId: 2,
      programName: 'Bienestar integral',
      executedAt: '2026-11-22',
      durationMinutes: 28,
      completionRate: 100,
      overallNotes: 'Sesión regenerativa completa.',
      exerciseResults: [
        { exerciseId: 5, exerciseName: 'Estiramiento de isquiotibiales', intensity: 'Bajo', completed: true, completedSets: 2 },
        { exerciseId: 3, exerciseName: 'Plancha', intensity: 'Medio', completed: true, completedSets: 3 },
      ],
    },
    {
      id: 1004,
      routineId: 10,
      routineName: 'Fuerza y Resistencia · Ciclo B',
      programId: 1,
      programName: 'Acondicionamiento físico',
      executedAt: '2026-11-19',
      durationMinutes: 34,
      completionRate: 60,
      overallNotes: 'Molestia leve en hombros al final del bloque.',
      exerciseResults: [
        { exerciseId: 5, exerciseName: 'Estiramiento de isquiotibiales', intensity: 'Bajo', completed: true, completedSets: 1 },
        { exerciseId: 1, exerciseName: 'Sentadilla', intensity: 'Bajo', completed: true, completedSets: 3 },
        { exerciseId: 2, exerciseName: 'Flexiones', intensity: 'Medio', completed: false, completedSets: 1 },
        { exerciseId: 3, exerciseName: 'Plancha', intensity: 'Medio', completed: true, completedSets: 3 },
        { exerciseId: 4, exerciseName: 'Caminata rápida', intensity: 'Alto', completed: false, completedSets: 0 },
      ],
    },
  ]

  private adjustmentRequests: RoutineAdjustmentRequest[] = [
    {
      id: 501,
      routineId: 11,
      routineName: 'Movilidad y Core · Base',
      trainerId: 11,
      trainerName: 'María González',
      reason: 'Aumentar ligeramente el tiempo de plancha porque ya la completo sin fatiga.',
      status: 'Aplicado',
      requestedAt: '2026-11-10',
      trainerResponse: 'Se ajustó la plancha a 35 segundos con 40 segundos de descanso.',
      resolvedAt: '2026-11-12',
    },
  ]

  async getProfileById(idUser: number): Promise<ClientProfile> {
    return {
      ...this.profile,
      idUser: idUser || this.profile.idUser,
      location: { ...this.profile.location },
      enrolledPrograms: this.profile.enrolledPrograms.map((program) => ({ ...program })),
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

  async deactivateAccount(_idUser: number): Promise<void> {
    this.profile = { ...this.profile, active: false }
  }

  async getRoutines(_idUser: number): Promise<ClientRoutine[]> {
    return this.routines.map((routine) => ({
      ...routine,
      exercises: [...routine.exercises],
      blocks: [...routine.blocks],
    }))
  }

  async getSessions(_idUser: number): Promise<WorkoutSession[]> {
    return [...this.sessions].sort((a, b) => b.executedAt.localeCompare(a.executedAt))
  }

  async logSession(
    _idUser: number,
    input: LogWorkoutSessionInput,
  ): Promise<WorkoutSession> {
    const routine = this.routines.find((item) => item.id === input.routineId)
    if (!routine) {
      throw new Error('La rutina seleccionada no existe.')
    }

    const completedCount = input.exerciseResults.filter((item) => item.completed).length
    const completionRate = Math.round(
      (completedCount / input.exerciseResults.length) * 100,
    )

    const session: WorkoutSession = {
      id: Math.max(0, ...this.sessions.map((item) => item.id)) + 1,
      routineId: routine.id,
      routineName: routine.name,
      programId: routine.programId,
      programName: routine.programName,
      executedAt: new Date().toISOString().slice(0, 10),
      durationMinutes: input.durationMinutes,
      completionRate,
      overallNotes: input.overallNotes,
      exerciseResults: input.exerciseResults.map((item) => {
        const exercise = routine.exercises.find((ex) => ex.id === item.exerciseId)
        return {
          ...item,
          exerciseName: exercise?.name ?? `Ejercicio #${item.exerciseId}`,
        }
      }),
    }

    this.sessions = [session, ...this.sessions]
    return session
  }

  async getAvailableTrainers(): Promise<TrainerOption[]> {
    return MOCK_TRAINERS.map((trainer) => ({ ...trainer }))
  }

  async getAdjustmentRequests(_idUser: number): Promise<RoutineAdjustmentRequest[]> {
    return [...this.adjustmentRequests]
  }

  async requestRoutineAdjustment(
    _idUser: number,
    input: RequestRoutineAdjustmentInput,
  ): Promise<RoutineAdjustmentRequest> {
    const routine = this.routines.find((item) => item.id === input.routineId)
    const trainer = MOCK_TRAINERS.find((item) => item.id === input.trainerId)

    if (!routine || !trainer) {
      throw new Error('Rutina o entrenador no válidos.')
    }

    const request: RoutineAdjustmentRequest = {
      id: Math.max(0, ...this.adjustmentRequests.map((item) => item.id)) + 1,
      routineId: routine.id,
      routineName: routine.name,
      trainerId: trainer.id,
      trainerName: trainer.name,
      reason: input.reason,
      status: 'Pendiente',
      requestedAt: new Date().toISOString().slice(0, 10),
    }

    this.adjustmentRequests = [request, ...this.adjustmentRequests]
    this.routines = this.routines.map((item) =>
      item.id === routine.id ? { ...item, status: 'En ajuste' } : item,
    )

    return request
  }

  async getProgressReport(
    _idUser: number,
    programId?: number,
  ): Promise<ClientProgressReport> {
    const filteredSessions = programId
      ? this.sessions.filter((session) => session.programId === programId)
      : this.sessions

    const totalSessions = filteredSessions.length
    const totalMinutes = filteredSessions.reduce(
      (sum, session) => sum + session.durationMinutes,
      0,
    )
    const averageCompletionRate =
      totalSessions > 0
        ? Math.round(
            filteredSessions.reduce((sum, session) => sum + session.completionRate, 0) /
              totalSessions,
          )
        : 0

    const byIntensity: IntensityProgressMetric[] = INTENSITY_ORDER.map((level) => {
      const entries = filteredSessions.flatMap((session) =>
        session.exerciseResults.filter((result) => result.intensity === level),
      )
      const totalExercises = entries.length
      const completedExercises = entries.filter((entry) => entry.completed).length

      return {
        intensity: level,
        totalExercises,
        completedExercises,
        completionRate:
          totalExercises > 0
            ? Math.round((completedExercises / totalExercises) * 100)
            : 0,
      }
    })

    const history: SessionProgressRow[] = filteredSessions.map((session) => ({
      sessionId: session.id,
      executedAt: session.executedAt,
      routineName: session.routineName,
      programName: session.programName,
      durationMinutes: session.durationMinutes,
      completedCount: session.exerciseResults.filter((item) => item.completed).length,
      totalCount: session.exerciseResults.length,
      completionRate: session.completionRate,
    }))

    return {
      totalSessions,
      averageCompletionRate,
      totalMinutes,
      byIntensity,
      history,
    }
  }
}