import { useCallback, useEffect, useMemo, useState } from 'react'

import { CancelAdjustmentRequest } from '../../application/use-cases/clients/CancelAdjustmentRequest'
import { GetAdjustmentRequests } from '../../application/use-cases/clients/GetAdjustmentRequests'
import { GetClientProgressReport } from '../../application/use-cases/clients/GetClientProgressReport'
import { GetClientRoutines } from '../../application/use-cases/clients/GetClientRoutines'
import { GetClientSessions } from '../../application/use-cases/clients/GetClientSessions'
import { GetEligibleTrainers } from '../../application/use-cases/clients/GetEligibleTrainers'
import { GetExerciseAbandonmentReport } from '../../application/use-cases/clients/GetExerciseAbandonmentReport'
import {
  CancelEnrollmentRequest,
  GetEnrollmentRequests,
  RequestProgramEnrollmentChange,
} from '../../application/use-cases/clients/ProgramEnrollmentRequests'
import { GetGymPrograms } from '../../application/use-cases/clients/GetGymPrograms'
import {
  CancelRoutineAssignmentRequest,
  GetAvailableProgramRoutines,
  GetRoutineAssignmentRequests as GetClientRoutineAssignmentRequests,
  RequestRoutineAssignment,
} from '../../application/use-cases/clients/RoutineAssignmentRequests'
import { LogWorkoutSession } from '../../application/use-cases/clients/LogWorkoutSession'
import { RequestRoutineAdjustment } from '../../application/use-cases/clients/RequestRoutineAdjustment'
import { GetExercises } from '../../application/use-cases/exercises/GetExercises'
import { GetMuscleGroups } from '../../application/use-cases/exercises/GetMuscleGroups'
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
import type {
  GymProgram,
  ProgramEnrollmentRequest,
} from '../../domain/entities/ClientProfile'
import type { Exercise, MuscleGroup } from '../../domain/entities/Exercise'
import { createClientRepository } from '../../infrastructure/repositories/clients/clientRepositoryFactory'
import { createExerciseRepository } from '../../infrastructure/repositories/exercises/exerciseRepositoryFactory'
import type { ClientSection } from '../components/client/clientNavigation'
import { useClientProfile } from './useClientProfile'

/** Filtros de programa, rutina y rango de fechas del reporte de progreso. */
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
  const requestProgramEnrollmentUseCase = useMemo(
    () => new RequestProgramEnrollmentChange(repository),
    [repository],
  )
  const cancelEnrollmentRequestUseCase = useMemo(
    () => new CancelEnrollmentRequest(repository),
    [repository],
  )
  const getAvailableProgramRoutinesUseCase = useMemo(
    () => new GetAvailableProgramRoutines(repository),
    [repository],
  )
  const getClientRoutineAssignmentRequestsUseCase = useMemo(
    () => new GetClientRoutineAssignmentRequests(repository),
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
  const [availableRoutines, setAvailableRoutines] = useState<
    AvailableProgramRoutine[]
  >([])
  const [routineAssignmentRequests, setRoutineAssignmentRequests] = useState<
    ClientRoutineAssignmentRequest[]
  >([])
  const [selectedAssignmentProgramId, setSelectedAssignmentProgramId] =
    useState<number | undefined>(undefined)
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
  const [isLoadingAvailableRoutines, setIsLoadingAvailableRoutines] =
    useState(false)
  const [isSubmittingRoutineRequest, setIsSubmittingRoutineRequest] =
    useState(false)

  /** Carga bajo demanda los entrenadores elegibles para una rutina dada. */
  const loadTrainersForRoutine = useCallback(
    async (routineId: number) => {
      if (trainersByRoutine[routineId]) {
        return trainersByRoutine[routineId]
      }
      try {
        const trainers = await getEligibleTrainersUseCase.execute(routineId)
        setTrainersByRoutine((current) => ({
          ...current,
          [routineId]: trainers,
        }))
        return trainers
      } catch {
        return []
      }
    },
    [getEligibleTrainersUseCase, trainersByRoutine],
  )

  useEffect(() => {
    let isMounted = true

    Promise.all([
      loadProfile(),
      getGymProgramsUseCase.execute().catch(() => []),
      getEnrollmentRequestsUseCase.execute().catch(() => []),
      getClientRoutineAssignmentRequestsUseCase.execute().catch(() => []),
      getRoutinesUseCase.execute(),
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
          loadedRoutineAssignmentRequests,
          loadedRoutines,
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
          setRoutineAssignmentRequests(loadedRoutineAssignmentRequests)
          setRoutines(loadedRoutines)
          setAdjustmentRequests(loadedRequests)
          setSessions(loadedSessions)
          setProgressReport(report)
          setAbandonmentReport(abandonment)
          setExercises(loadedExercises)
          setMuscleGroups(loadedGroups)
          setLoadError(null)

          const firstActiveRoutine = loadedRoutines.find(
            (item) => item.isActive,
          )
          if (firstActiveRoutine) {
            const trainers = await getEligibleTrainersUseCase
              .execute(firstActiveRoutine.id)
              .catch(() => [])
            if (isMounted) {
              setTrainersByRoutine({ [firstActiveRoutine.id]: trainers })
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
    getClientRoutineAssignmentRequestsUseCase,
    getEnrollmentRequestsUseCase,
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

  /** Rutina activa del cliente (`assignmentState === 'Activo'`), o null si no tiene ninguna. */
  const activeRoutine = useMemo(
    () => routines.find((routine) => routine.isActive) ?? null,
    [routines],
  )

  /** Envía una solicitud de inscripción, reasignación o baja de programa. */
  const requestProgramChange = useCallback(
    async (
      programId: number,
      action: 'enroll' | 'reactivate' | 'drop',
    ) => {
      setIsSubmittingProgramRequest(true)
      try {
        const created = await requestProgramEnrollmentUseCase.execute({
          clientId: idUser,
          programId,
          action,
        })
        const requests = await getEnrollmentRequestsUseCase
          .execute()
          .catch(() => null)
        if (requests) setEnrollmentRequests(requests)
        return created
      } finally {
        setIsSubmittingProgramRequest(false)
      }
    },
    [
      getEnrollmentRequestsUseCase,
      idUser,
      requestProgramEnrollmentUseCase,
    ],
  )

  /** Cancela una solicitud de inscripción pendiente y refresca el listado. */
  const cancelProgramRequest = useCallback(
    async (requestId: number) => {
      setIsSubmittingProgramRequest(true)
      try {
        await cancelEnrollmentRequestUseCase.execute(requestId)
        const requests = await getEnrollmentRequestsUseCase
          .execute()
          .catch(() => null)
        if (requests) setEnrollmentRequests(requests)
      } finally {
        setIsSubmittingProgramRequest(false)
      }
    },
    [cancelEnrollmentRequestUseCase, getEnrollmentRequestsUseCase],
  )

  /** Carga las rutinas aprobadas que el cliente aún no tiene asignadas. */
  const loadAvailableRoutines = useCallback(
    async (programId: number) => {
      setSelectedAssignmentProgramId(programId)
      setIsLoadingAvailableRoutines(true)
      try {
        setAvailableRoutines(
          await getAvailableProgramRoutinesUseCase.execute(programId),
        )
      } catch {
        setAvailableRoutines([])
      } finally {
        setIsLoadingAvailableRoutines(false)
      }
    },
    [getAvailableProgramRoutinesUseCase],
  )

  /** Solicita la asignación de una rutina aprobada y refresca el listado. */
  const requestRoutineAssignment = useCallback(
    async (clientId: number, routineId: number) => {
      setIsSubmittingRoutineRequest(true)
      try {
        const created = await requestRoutineAssignmentUseCase.execute(
          clientId,
          routineId,
        )
        const requests = await getClientRoutineAssignmentRequestsUseCase
          .execute()
          .catch(() => null)
        if (requests) setRoutineAssignmentRequests(requests)
        return created
      } finally {
        setIsSubmittingRoutineRequest(false)
      }
    },
    [
      getClientRoutineAssignmentRequestsUseCase,
      requestRoutineAssignmentUseCase,
    ],
  )

  /** Cancela una solicitud de asignación pendiente y refresca el listado. */
  const cancelRoutineAssignment = useCallback(
    async (requestId: number) => {
      setIsSubmittingRoutineRequest(true)
      try {
        await cancelRoutineAssignmentUseCase.execute(requestId)
        const requests = await getClientRoutineAssignmentRequestsUseCase
          .execute()
          .catch(() => null)
        if (requests) setRoutineAssignmentRequests(requests)
      } finally {
        setIsSubmittingRoutineRequest(false)
      }
    },
    [
      cancelRoutineAssignmentUseCase,
      getClientRoutineAssignmentRequestsUseCase,
    ],
  )

  /** Filtra el reporte de progreso por programa, rutina y/o rango de fechas. */
  const filterProgress = useCallback(
    async (filters: ProgressFilters) => {
      setSelectedProgramId(filters.programId)
      setSelectedRoutineId(filters.routineId)
      setSelectedDateFrom(filters.dateFrom)
      setSelectedDateTo(filters.dateTo)
      try {
        const report = await getProgressUseCase.execute(
          idUser,
          filters.programId,
          filters.routineId,
          filters.dateFrom,
          filters.dateTo,
        )
        setProgressReport(report)
        const abandonment = await getAbandonmentUseCase
          .execute(filters.programId)
          .catch(() => null)
        if (abandonment) setAbandonmentReport(abandonment)
        setLoadError(null)
      } catch (error) {
        setLoadError(
          error instanceof Error
            ? error.message
            : 'No se pudo filtrar el reporte de progreso.',
        )
      }
    },
    [getAbandonmentUseCase, getProgressUseCase, idUser],
  )

  /** Registra una sesión ejecutada y refresca el historial y el reporte. */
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
            getAbandonmentUseCase.execute(selectedProgramId).catch(() => null),
          ])
        setSessions(updatedSessions)
        setProgressReport(updatedReport)
        if (updatedAbandonment) setAbandonmentReport(updatedAbandonment)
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

  return {
    section,
    setSection,
    gymPrograms,
    enrollmentRequests,
    availableRoutines,
    routineAssignmentRequests,
    selectedAssignmentProgramId,
    routines,
    activeRoutine,
    exercises,
    muscleGroups,
    trainersByRoutine,
    loadTrainersForRoutine,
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
    requestProgramChange,
    cancelProgramRequest,
    isLoadingAvailableRoutines,
    isSubmittingRoutineRequest,
    loadAvailableRoutines,
    requestRoutineAssignment,
    cancelRoutineAssignment,
    filterProgress,
    logSession,
    requestAdjustment,
    cancelAdjustment,
    profileState,
  }
}