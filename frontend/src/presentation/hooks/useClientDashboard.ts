import { useCallback, useEffect, useMemo, useState } from 'react'

import { CancelAdjustmentRequest } from '../../application/use-cases/clients/CancelAdjustmentRequest'
import { GetAdjustmentRequests } from '../../application/use-cases/clients/GetAdjustmentRequests'
import { GetClientProgressReport } from '../../application/use-cases/clients/GetClientProgressReport'
import { GetClientRoutines } from '../../application/use-cases/clients/GetClientRoutines'
import { GetClientSessions } from '../../application/use-cases/clients/GetClientSessions'
import { GetEligibleTrainers } from '../../application/use-cases/clients/GetEligibleTrainers'
import { GetExerciseAbandonmentReport } from '../../application/use-cases/clients/GetExerciseAbandonmentReport'
import { GetGymPrograms } from '../../application/use-cases/clients/GetGymPrograms'
import { LogWorkoutSession } from '../../application/use-cases/clients/LogWorkoutSession'
import {
  CancelEnrollmentRequest,
  GetEnrollmentRequests,
  RequestProgramEnrollmentChange,
} from '../../application/use-cases/clients/ProgramEnrollmentRequests'
import { RequestRoutineAdjustment } from '../../application/use-cases/clients/RequestRoutineAdjustment'
import {
  CancelRoutineAssignmentRequest,
  GetAvailableProgramRoutines,
  GetRoutineAssignmentRequests,
  RequestRoutineAssignment,
} from '../../application/use-cases/clients/RoutineAssignmentRequests'
import { GetExercises } from '../../application/use-cases/exercises/GetExercises'
import { GetMuscleGroups } from '../../application/use-cases/exercises/GetMuscleGroups'
import type {
  GymProgram,
  ProgramEnrollmentRequest,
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
import type { Exercise, MuscleGroup } from '../../domain/entities/Exercise'
import { createClientRepository } from '../../infrastructure/repositories/clientRepositoryFactory'
import { createExerciseRepository } from '../../infrastructure/repositories/exerciseRepositoryFactory'
import type { ClientSection } from '../components/client/clientNavigation'
import { useClientProfile } from './useClientProfile'

export type ProgressFilters = {
  programId?: number
  routineId?: number
  dateFrom?: string
  dateTo?: string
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
  const getEnrollmentRequestsUseCase = useMemo(
    () => new GetEnrollmentRequests(repository),
    [repository],
  )
  const requestEnrollmentChangeUseCase = useMemo(
    () => new RequestProgramEnrollmentChange(repository),
    [repository],
  )
  const cancelEnrollmentRequestUseCase = useMemo(
    () => new CancelEnrollmentRequest(repository),
    [repository],
  )
  const getRoutinesUseCase = useMemo(
    () => new GetClientRoutines(repository),
    [repository],
  )
  const getAvailableRoutinesUseCase = useMemo(
    () => new GetAvailableProgramRoutines(repository),
    [repository],
  )
  const getRoutineAssignmentRequestsUseCase = useMemo(
    () => new GetRoutineAssignmentRequests(repository),
    [repository],
  )
  const requestRoutineAssignmentUseCase = useMemo(
    () => new RequestRoutineAssignment(repository),
    [repository],
  )
  const cancelRoutineAssignmentUseCase = useMemo(
    () => new CancelRoutineAssignmentRequest(repository),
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
  const getAbandonmentUseCase = useMemo(
    () => new GetExerciseAbandonmentReport(repository),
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
  const [enrollmentRequests, setEnrollmentRequests] = useState<
    ProgramEnrollmentRequest[]
  >([])
  const [routines, setRoutines] = useState<ClientRoutine[]>([])
  const [availableRoutinesByProgram, setAvailableRoutinesByProgram] = useState<
    Record<number, AvailableProgramRoutine[]>
  >({})
  const [routineAssignmentRequests, setRoutineAssignmentRequests] = useState<
    ClientRoutineAssignmentRequest[]
  >([])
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
  const [abandonmentReport, setAbandonmentReport] =
    useState<ExerciseAbandonmentReport | null>(null)

  const [selectedProgramId, setSelectedProgramId] = useState<number | undefined>(
    undefined,
  )
  const [selectedRoutineId, setSelectedRoutineId] = useState<number | undefined>(
    undefined,
  )
  const [selectedDateFrom, setSelectedDateFrom] = useState<string | undefined>(
    undefined,
  )
  const [selectedDateTo, setSelectedDateTo] = useState<string | undefined>(
    undefined,
  )

  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isLoggingSession, setIsLoggingSession] = useState(false)
  const [isSubmittingAdjustment, setIsSubmittingAdjustment] = useState(false)
  const [isSubmittingProgramRequest, setIsSubmittingProgramRequest] =
    useState(false)
  const [isSubmittingRoutineRequest, setIsSubmittingRoutineRequest] =
    useState(false)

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

  /** Carga bajo demanda rutinas aprobadas aún no asignadas de un programa. */
  const loadAvailableRoutinesForProgram = useCallback(
    async (programId: number) => {
      const items = await getAvailableRoutinesUseCase.execute(programId)
      setAvailableRoutinesByProgram((current) => ({
        ...current,
        [programId]: items,
      }))
      return items
    },
    [getAvailableRoutinesUseCase],
  )

  useEffect(() => {
    let isMounted = true

    Promise.all([
      loadProfile(),
      getGymProgramsUseCase.execute().catch(() => []),
      getEnrollmentRequestsUseCase.execute().catch(() => []),
      getRoutinesUseCase.execute(),
      getRoutineAssignmentRequestsUseCase.execute().catch(() => []),
      getAdjustmentRequestsUseCase.execute(),
      getSessionsUseCase.execute(idUser),
      getProgressUseCase.execute(idUser),
      getAbandonmentUseCase.execute().catch(() => null),
      getExercisesUseCase.execute().catch(() => []),
      getMuscleGroupsUseCase.execute().catch(() => []),
    ])
      .then(
        async ([
          ,
          loadedGymPrograms,
          loadedEnrollmentRequests,
          loadedRoutines,
          loadedRoutineRequests,
          loadedRequests,
          loadedSessions,
          report,
          abandonment,
          loadedExercises,
          loadedGroups,
        ]) => {
          if (!isMounted) return
          setGymPrograms(loadedGymPrograms)
          setEnrollmentRequests(loadedEnrollmentRequests)
          setRoutines(loadedRoutines)
          setRoutineAssignmentRequests(loadedRoutineRequests)
          setAdjustmentRequests(loadedRequests)
          setSessions(loadedSessions)
          setProgressReport(report)
          setAbandonmentReport(abandonment)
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
    getAbandonmentUseCase,
    getAdjustmentRequestsUseCase,
    getEligibleTrainersUseCase,
    getEnrollmentRequestsUseCase,
    getExercisesUseCase,
    getGymProgramsUseCase,
    getMuscleGroupsUseCase,
    getProgressUseCase,
    getRoutineAssignmentRequestsUseCase,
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

  const resolvedClientId = profileState.profile?.idUser ?? idUser

  /** Filtra el reporte de progreso y abandono por programa, rutina y fechas. */
  const filterProgress = useCallback(
    async (filters: ProgressFilters) => {
      setSelectedProgramId(filters.programId)
      setSelectedRoutineId(filters.routineId)
      setSelectedDateFrom(filters.dateFrom)
      setSelectedDateTo(filters.dateTo)

      const [report, abandonment] = await Promise.all([
        getProgressUseCase.execute(
          idUser,
          filters.programId,
          filters.routineId,
          filters.dateFrom,
          filters.dateTo,
        ),
        getAbandonmentUseCase.execute(filters.programId).catch(() => null),
      ])

      setProgressReport(report)
      setAbandonmentReport(abandonment)
    },
    [getAbandonmentUseCase, getProgressUseCase, idUser],
  )

  /** Registra una sesión ejecutada y refresca el historial y los reportes. */
  const logSession = useCallback(
    async (input: LogWorkoutSessionInput) => {
      setIsLoggingSession(true)
      try {
        const created = await logSessionUseCase.execute(idUser, input)
        const [updatedSessions, updatedReport, updatedAbandonment] =
          await Promise.all([
            getSessionsUseCase.execute(idUser),
            getProgressUseCase.execute(
              idUser,
              selectedProgramId,
              selectedRoutineId,
              selectedDateFrom,
              selectedDateTo,
            ),
            getAbandonmentUseCase
              .execute(selectedProgramId)
              .catch(() => null),
          ])
        setSessions(updatedSessions)
        setProgressReport(updatedReport)
        setAbandonmentReport(updatedAbandonment)
        return created
      } finally {
        setIsLoggingSession(false)
      }
    },
    [
      getAbandonmentUseCase,
      getProgressUseCase,
      getSessionsUseCase,
      idUser,
      logSessionUseCase,
      selectedDateFrom,
      selectedDateTo,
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

  /** Solicita inscripción, baja o reincorporación en un programa. */
  const requestProgramChange = useCallback(
    async (programId: number, action: 'enroll' | 'reactivate' | 'drop') => {
      setIsSubmittingProgramRequest(true)
      try {
        const created = await requestEnrollmentChangeUseCase.execute({
          clientId: resolvedClientId,
          programId,
          action,
        })
        const updated = await getEnrollmentRequestsUseCase.execute()
        setEnrollmentRequests(updated)
        return created
      } finally {
        setIsSubmittingProgramRequest(false)
      }
    },
    [
      getEnrollmentRequestsUseCase,
      requestEnrollmentChangeUseCase,
      resolvedClientId,
    ],
  )

  /** Cancela una solicitud pendiente de inscripción a programa. */
  const cancelEnrollmentRequest = useCallback(
    async (requestId: number) => {
      setIsSubmittingProgramRequest(true)
      try {
        await cancelEnrollmentRequestUseCase.execute(requestId)
        const updated = await getEnrollmentRequestsUseCase.execute()
        setEnrollmentRequests(updated)
      } finally {
        setIsSubmittingProgramRequest(false)
      }
    },
    [cancelEnrollmentRequestUseCase, getEnrollmentRequestsUseCase],
  )

  /** Solicita asignación de una rutina aprobada al cliente. */
  const requestRoutineAssignment = useCallback(
    async (routineId: number) => {
      setIsSubmittingRoutineRequest(true)
      try {
        const created = await requestRoutineAssignmentUseCase.execute(
          resolvedClientId,
          routineId,
        )
        const updated = await getRoutineAssignmentRequestsUseCase.execute()
        setRoutineAssignmentRequests(updated)
        return created
      } finally {
        setIsSubmittingRoutineRequest(false)
      }
    },
    [
      getRoutineAssignmentRequestsUseCase,
      requestRoutineAssignmentUseCase,
      resolvedClientId,
    ],
  )

  /** Cancela una solicitud pendiente de asignación de rutina. */
  const cancelRoutineAssignmentRequest = useCallback(
    async (requestId: number) => {
      setIsSubmittingRoutineRequest(true)
      try {
        await cancelRoutineAssignmentUseCase.execute(requestId)
        const updated = await getRoutineAssignmentRequestsUseCase.execute()
        setRoutineAssignmentRequests(updated)
      } finally {
        setIsSubmittingRoutineRequest(false)
      }
    },
    [cancelRoutineAssignmentUseCase, getRoutineAssignmentRequestsUseCase],
  )

  return {
    section,
    setSection,
    gymPrograms,
    enrollmentRequests,
    routines,
    activeRoutine,
    availableRoutinesByProgram,
    routineAssignmentRequests,
    exercises,
    muscleGroups,
    trainersByRoutine,
    loadTrainersForRoutine,
    loadAvailableRoutinesForProgram,
    adjustmentRequests,
    sessions,
    progressReport,
    abandonmentReport,
    selectedProgramId,
    selectedRoutineId,
    selectedDateFrom,
    selectedDateTo,
    isLoading,
    loadError,
    isLoggingSession,
    isSubmittingAdjustment,
    isSubmittingProgramRequest,
    isSubmittingRoutineRequest,
    filterProgress,
    logSession,
    requestAdjustment,
    cancelAdjustment,
    requestProgramChange,
    cancelEnrollmentRequest,
    requestRoutineAssignment,
    cancelRoutineAssignmentRequest,
    profileState,
  }
}