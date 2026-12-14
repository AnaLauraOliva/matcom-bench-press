import { useCallback, useEffect, useMemo, useState } from 'react'

import { CancelAdjustmentRequest } from '../../application/use-cases/clients/CancelAdjustmentRequest'
import { GetAdjustmentRequests } from '../../application/use-cases/clients/GetAdjustmentRequests'
import { GetClientProgressReport } from '../../application/use-cases/clients/GetClientProgressReport'
import { GetClientRoutines } from '../../application/use-cases/clients/GetClientRoutines'
import { GetClientSessions } from '../../application/use-cases/clients/GetClientSessions'
import { GetEligibleTrainers } from '../../application/use-cases/clients/GetEligibleTrainers'
import { GetGymPrograms } from '../../application/use-cases/clients/GetGymPrograms'
import { LogWorkoutSession } from '../../application/use-cases/clients/LogWorkoutSession'
import { RequestRoutineAdjustment } from '../../application/use-cases/clients/RequestRoutineAdjustment'
import { GetExercises } from '../../application/use-cases/exercises/GetExercises'
import { GetMuscleGroups } from '../../application/use-cases/exercises/GetMuscleGroups'
import type { GymProgram } from '../../domain/entities/ClientProfile'
import type {
  ClientProgressReport,
  ClientRoutine,
  LogWorkoutSessionInput,
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
  TrainerOption,
  WorkoutSession,
} from '../../domain/entities/ClientTraining'
import type { Exercise, MuscleGroup } from '../../domain/entities/Exercise'
import { createClientRepository } from '../../infrastructure/repositories/clientRepositoryFactory'
import { createExerciseRepository } from '../../infrastructure/repositories/exerciseRepositoryFactory'
import type { ClientSection } from '../components/client/clientNavigation'
import { useClientProfile } from './useClientProfile'

export type ProgressFilters = {
  programId?: number
  routineId?: number
}

/**
 * Presentation Model / ViewModel del panel del cliente (patrón MVVM).
 * Centraliza el estado de la interfaz y delega la lógica a los casos de uso.
 */
export function useClientDashboard(idUser: number) {
  const repository = useMemo(() => createClientRepository(), [])
  const exerciseRepository = useMemo(() => createExerciseRepository(), [])

  const getGymProgramsUseCase = useMemo(
    () => new GetGymPrograms(repository),
    [repository],
  )
  const getRoutinesUseCase = useMemo(
    () => new GetClientRoutines(repository),
    [repository],
  )
  const getEligibleTrainersUseCase = useMemo(
    () => new GetEligibleTrainers(repository),
    [repository],
  )
  const getAdjustmentRequestsUseCase = useMemo(
    () => new GetAdjustmentRequests(repository),
    [repository],
  )
  const getSessionsUseCase = useMemo(
    () => new GetClientSessions(repository),
    [repository],
  )
  const getProgressUseCase = useMemo(
    () => new GetClientProgressReport(repository),
    [repository],
  )
  const requestAdjustmentUseCase = useMemo(
    () => new RequestRoutineAdjustment(repository),
    [repository],
  )
  const cancelAdjustmentUseCase = useMemo(
    () => new CancelAdjustmentRequest(repository),
    [repository],
  )
  const logSessionUseCase = useMemo(
    () => new LogWorkoutSession(repository),
    [repository],
  )
  const getExercisesUseCase = useMemo(
    () => new GetExercises(exerciseRepository),
    [exerciseRepository],
  )
  const getMuscleGroupsUseCase = useMemo(
    () => new GetMuscleGroups(exerciseRepository),
    [exerciseRepository],
  )

  const profileState = useClientProfile(idUser, repository)
  const { loadProfile } = profileState

  const [section, setSection] = useState<ClientSection>('overview')
  const [gymPrograms, setGymPrograms] = useState<GymProgram[]>([])
  const [routines, setRoutines] = useState<ClientRoutine[]>([])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [muscleGroups, setMuscleGroups] = useState<MuscleGroup[]>([])
  const [trainersByRoutine, setTrainersByRoutine] = useState<
    Record<number, TrainerOption[]>
  >({})
  const [adjustmentRequests, setAdjustmentRequests] = useState<
    RoutineAdjustmentRequest[]
  >([])
  const [sessions, setSessions] = useState<WorkoutSession[]>([])
  const [progressReport, setProgressReport] =
    useState<ClientProgressReport | null>(null)
  const [selectedProgramId, setSelectedProgramId] = useState<number | undefined>(
    undefined,
  )
  const [selectedRoutineId, setSelectedRoutineId] = useState<number | undefined>(
    undefined,
  )

  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isLoggingSession, setIsLoggingSession] = useState(false)
  const [isSubmittingAdjustment, setIsSubmittingAdjustment] = useState(false)

  /** Carga bajo demanda los entrenadores elegibles para una rutina dada. */
  const loadTrainersForRoutine = useCallback(
    async (routineId: number) => {
      if (trainersByRoutine[routineId]) {
        return trainersByRoutine[routineId]
      }
      const trainers = await getEligibleTrainersUseCase.execute(routineId)
      setTrainersByRoutine((current) => ({
        ...current,
        [routineId]: trainers,
      }))
      return trainers
    },
    [getEligibleTrainersUseCase, trainersByRoutine],
  )

  useEffect(() => {
    let isMounted = true

    Promise.all([
      loadProfile(),
      getGymProgramsUseCase.execute().catch(() => []),
      getRoutinesUseCase.execute(),
      getAdjustmentRequestsUseCase.execute(),
      getSessionsUseCase.execute(idUser),
      getProgressUseCase.execute(idUser),
      getExercisesUseCase.execute().catch(() => []),
      getMuscleGroupsUseCase.execute().catch(() => []),
    ])
      .then(
        async ([
          ,
          loadedGymPrograms,
          loadedRoutines,
          loadedRequests,
          loadedSessions,
          report,
          loadedExercises,
          loadedGroups,
        ]) => {
          if (!isMounted) return
          setGymPrograms(loadedGymPrograms)
          setRoutines(loadedRoutines)
          setAdjustmentRequests(loadedRequests)
          setSessions(loadedSessions)
          setProgressReport(report)
          setExercises(loadedExercises)
          setMuscleGroups(loadedGroups)
          setLoadError(null)

          const firstRoutine =
            loadedRoutines.find((item) => item.isActive) ?? loadedRoutines[0]
          if (firstRoutine) {
            const trainers = await getEligibleTrainersUseCase
              .execute(firstRoutine.id)
              .catch(() => [])
            if (isMounted) {
              setTrainersByRoutine({ [firstRoutine.id]: trainers })
            }
          }

          if (isMounted) setIsLoading(false)
        },
      )
      .catch((error) => {
        if (!isMounted) return
        setLoadError(
          error instanceof Error
            ? error.message
            : 'No se pudo cargar la información de tu panel de entrenamiento.',
        )
        setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [
    getAdjustmentRequestsUseCase,
    getEligibleTrainersUseCase,
    getExercisesUseCase,
    getGymProgramsUseCase,
    getMuscleGroupsUseCase,
    getProgressUseCase,
    getRoutinesUseCase,
    getSessionsUseCase,
    idUser,
    loadProfile,
  ])

  /** Rutina activa prioritaria para consulta inmediata en sesión. */
  const activeRoutine = useMemo(
    () => routines.find((routine) => routine.isActive) ?? routines[0] ?? null,
    [routines],
  )

  /** Filtra el reporte de progreso por programa y/o rutina. */
  const filterProgress = useCallback(
    async (filters: ProgressFilters) => {
      setSelectedProgramId(filters.programId)
      setSelectedRoutineId(filters.routineId)
      const report = await getProgressUseCase.execute(
        idUser,
        filters.programId,
        filters.routineId,
      )
      setProgressReport(report)
    },
    [getProgressUseCase, idUser],
  )

  /** Registra una sesión ejecutada y refresca el historial y el reporte. */
  const logSession = useCallback(
    async (input: LogWorkoutSessionInput) => {
      setIsLoggingSession(true)
      try {
        const created = await logSessionUseCase.execute(idUser, input)
        const [updatedSessions, updatedReport] = await Promise.all([
          getSessionsUseCase.execute(idUser),
          getProgressUseCase.execute(
            idUser,
            selectedProgramId,
            selectedRoutineId,
          ),
        ])
        setSessions(updatedSessions)
        setProgressReport(updatedReport)
        return created
      } finally {
        setIsLoggingSession(false)
      }
    },
    [
      getProgressUseCase,
      getSessionsUseCase,
      idUser,
      logSessionUseCase,
      selectedProgramId,
      selectedRoutineId,
    ],
  )

  /** Envía una solicitud virtual de ajuste y refresca el listado. */
  const requestAdjustment = useCallback(
    async (input: RequestRoutineAdjustmentInput) => {
      setIsSubmittingAdjustment(true)
      try {
        const created = await requestAdjustmentUseCase.execute(input)
        const updatedRequests = await getAdjustmentRequestsUseCase.execute()
        setAdjustmentRequests(updatedRequests)
        return created
      } finally {
        setIsSubmittingAdjustment(false)
      }
    },
    [getAdjustmentRequestsUseCase, requestAdjustmentUseCase],
  )

  /** Cancela una solicitud de ajuste abierta y refresca el listado. */
  const cancelAdjustment = useCallback(
    async (requestId: number) => {
      setIsSubmittingAdjustment(true)
      try {
        const updated = await cancelAdjustmentUseCase.execute(requestId)
        const updatedRequests = await getAdjustmentRequestsUseCase.execute()
        setAdjustmentRequests(updatedRequests)
        return updated
      } finally {
        setIsSubmittingAdjustment(false)
      }
    },
    [cancelAdjustmentUseCase, getAdjustmentRequestsUseCase],
  )

  return {
    section,
    setSection,
    gymPrograms,
    routines,
    activeRoutine,
    exercises,
    muscleGroups,
    trainersByRoutine,
    loadTrainersForRoutine,
    adjustmentRequests,
    sessions,
    progressReport,
    selectedProgramId,
    selectedRoutineId,
    isLoading,
    loadError,
    isLoggingSession,
    isSubmittingAdjustment,
    filterProgress,
    logSession,
    requestAdjustment,
    cancelAdjustment,
    profileState,
  }
}