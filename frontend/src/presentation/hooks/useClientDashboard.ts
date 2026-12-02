import { useCallback, useEffect, useMemo, useState } from 'react'

import { GetClientProgressReport } from '../../application/use-cases/client/GetClientProgressReport'
import { GetClientRoutines } from '../../application/use-cases/client/GetClientRoutines'
import { GetClientSessions } from '../../application/use-cases/client/GetClientSessions'
import { GetRoutineAdjustments } from '../../application/use-cases/client/GetRoutineAdjustments'
import { LogWorkoutSession } from '../../application/use-cases/client/LogWorkoutSession'
import { RequestRoutineAdjustment } from '../../application/use-cases/client/RequestRoutineAdjustment'
import type {
  ClientProgressReport,
  ClientRoutine,
  LogWorkoutSessionInput,
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
  TrainerOption,
  WorkoutSession,
} from '../../domain/entities/ClientTraining'
import { createClientRepository } from '../../infrastructure/repositories/clientRepositoryFactory'
import type { ClientSection } from '../components/client/clientNavigation'
import { useClientProfile } from './useClientProfile'

/**
 * Presentation Model / ViewModel del panel del cliente (patrón MVVM).
 * Centraliza el estado de la interfaz y delega la lógica de negocio a los casos de uso.
 */
export function useClientDashboard(idUser: number) {
  const repository = useMemo(() => createClientRepository(), [])

  const getRoutinesUseCase = useMemo(
    () => new GetClientRoutines(repository),
    [repository],
  )
  const getSessionsUseCase = useMemo(
    () => new GetClientSessions(repository),
    [repository],
  )
  const getAdjustmentsUseCase = useMemo(
    () => new GetRoutineAdjustments(repository),
    [repository],
  )
  const getProgressUseCase = useMemo(
    () => new GetClientProgressReport(repository),
    [repository],
  )
  const logSessionUseCase = useMemo(
    () => new LogWorkoutSession(repository),
    [repository],
  )
  const requestAdjustmentUseCase = useMemo(
    () => new RequestRoutineAdjustment(repository),
    [repository],
  )

  const profileState = useClientProfile(idUser, repository)
  const { loadProfile } = profileState

  const [section, setSection] = useState<ClientSection>('overview')
  const [routines, setRoutines] = useState<ClientRoutine[]>([])
  const [sessions, setSessions] = useState<WorkoutSession[]>([])
  const [trainers, setTrainers] = useState<TrainerOption[]>([])
  const [adjustmentRequests, setAdjustmentRequests] = useState<
    RoutineAdjustmentRequest[]
  >([])
  const [progressReport, setProgressReport] =
    useState<ClientProgressReport | null>(null)
  const [selectedProgramId, setSelectedProgramId] = useState<number | undefined>(
    undefined,
  )

  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isLoggingSession, setIsLoggingSession] = useState(false)
  const [isRequestingAdjustment, setIsRequestingAdjustment] = useState(false)

  useEffect(() => {
    let isMounted = true
    setIsLoading(true)
    setLoadError(null)

    Promise.all([
      loadProfile(),
      getRoutinesUseCase.execute(idUser),
      getSessionsUseCase.execute(idUser),
      getAdjustmentsUseCase.execute(idUser),
      getProgressUseCase.execute(idUser),
    ])
      .then(([, loadedRoutines, loadedSessions, adjustmentCtx, report]) => {
        if (!isMounted) return
        setRoutines(loadedRoutines)
        setSessions(loadedSessions)
        setTrainers(adjustmentCtx.trainers)
        setAdjustmentRequests(adjustmentCtx.requests)
        setProgressReport(report)
        setIsLoading(false)
      })
      .catch(() => {
        if (!isMounted) return
        setLoadError('No se pudo cargar la información de tu panel de entrenamiento.')
        setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [
    getAdjustmentsUseCase,
    getProgressUseCase,
    getRoutinesUseCase,
    getSessionsUseCase,
    idUser,
    loadProfile,
  ])

  /** Rutina activa prioritaria para acceso inmediato durante el entrenamiento. */
  const activeRoutine = useMemo(
    () => routines.find((routine) => routine.isActive) ?? routines[0] ?? null,
    [routines],
  )

  /** Filtra el reporte de progreso por un programa específico o muestra todos. */
  const filterProgressByProgram = useCallback(
    async (programId?: number) => {
      setSelectedProgramId(programId)
      const report = await getProgressUseCase.execute(idUser, programId)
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
          getProgressUseCase.execute(idUser, selectedProgramId),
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
    ],
  )

  /** Envía una solicitud virtual de ajuste y actualiza el estado de las rutinas. */
  const requestAdjustment = useCallback(
    async (input: RequestRoutineAdjustmentInput) => {
      setIsRequestingAdjustment(true)
      try {
        const created = await requestAdjustmentUseCase.execute(idUser, input)
        const [updatedRoutines, adjustmentCtx] = await Promise.all([
          getRoutinesUseCase.execute(idUser),
          getAdjustmentsUseCase.execute(idUser),
        ])
        setRoutines(updatedRoutines)
        setAdjustmentRequests(adjustmentCtx.requests)
        return created
      } finally {
        setIsRequestingAdjustment(false)
      }
    },
    [
      getAdjustmentsUseCase,
      getRoutinesUseCase,
      idUser,
      requestAdjustmentUseCase,
    ],
  )

  return {
    section,
    setSection,
    routines,
    activeRoutine,
    sessions,
    trainers,
    adjustmentRequests,
    progressReport,
    selectedProgramId,
    isLoading,
    loadError,
    isLoggingSession,
    isRequestingAdjustment,
    filterProgressByProgram,
    logSession,
    requestAdjustment,
    profileState,
  }
}