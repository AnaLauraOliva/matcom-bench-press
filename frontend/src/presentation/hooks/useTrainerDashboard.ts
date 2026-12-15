import { useEffect, useState } from 'react'

import type { AssignRoutineInput } from '../../application/ports/RoutineAssignmentRepository'
import { GetOpenAdjustmentRequests } from '../../application/use-cases/adjustments/GetOpenAdjustmentRequests'
import { AssignRoutine } from '../../application/use-cases/clients/AssignRoutine'
import { GetClientEnrollments } from '../../application/use-cases/clients/GetClientEnrollments'
import { GetRoutineAssignmentRequests } from '../../application/use-cases/clients/GetRoutineAssignmentRequests'
import { RejectRoutineAssignmentRequest } from '../../application/use-cases/clients/RejectRoutineAssignmentRequest'
import { CreateExercise } from '../../application/use-cases/exercises/CreateExercise'
import { GetExercises } from '../../application/use-cases/exercises/GetExercises'
import { GetMuscleGroups } from '../../application/use-cases/exercises/GetMuscleGroups'
import { GetPrograms } from '../../application/use-cases/programs/GetPrograms'
import { DeleteRoutine } from '../../application/use-cases/routines/DeleteRoutine'
import { GetRoutines } from '../../application/use-cases/routines/GetRoutines'
import { ValidateRoutine } from '../../application/use-cases/routines/ValidateRoutine'
import {
  pendingClientAssignments,
  type ClientProgramEnrollment,
  type RoutineAssignmentRequest,
} from '../../domain/entities/ClientAssignment'
import type {
  CreateExerciseInput,
  Exercise,
  MuscleGroup,
} from '../../domain/entities/Exercise'
import {
  pendingRoutinesToValidate,
  rejectedRoutinesToCorrect,
  type RoutineSummary,
  type RoutineValidationInput,
} from '../../domain/entities/Routine'
import type { RoutineAdjustmentRequest } from '../../domain/entities/RoutineAdjustmentRequest'
import { summarizeClientActivity } from '../../domain/entities/TrainerDashboard'
import {
  attendsProgram,
  type TrainingProgramSummary,
} from '../../domain/entities/TrainingProgram'
import { createAdjustmentRequestRepository } from '../../infrastructure/repositories/adjustments/adjustmentRequestRepositoryFactory'
import { createExerciseRepository } from '../../infrastructure/repositories/exercises/exerciseRepositoryFactory'
import { createProgramRepository } from '../../infrastructure/repositories/programs/programRepositoryFactory'
import { createRoutineAssignmentRepository } from '../../infrastructure/repositories/assignments/routineAssignmentRepositoryFactory'
import { createRoutineRepository } from '../../infrastructure/repositories/routines/routineRepositoryFactory'
import { createRoutineValidationRepository } from '../../infrastructure/repositories/validations/routineValidationRepositoryFactory'
import type { TrainerSection } from '../components/trainer/shared/trainerNavigation'
import { useAuthSession } from '../contexts/useAuthSession'
import { useTrainerProfile } from './useTrainerProfile'

const exerciseRepository = createExerciseRepository()
const getExercises = new GetExercises(exerciseRepository)
const getMuscleGroups = new GetMuscleGroups(exerciseRepository)
const createExercise = new CreateExercise(exerciseRepository)
const programRepository = createProgramRepository()
const getPrograms = new GetPrograms(programRepository)
const routineRepository = createRoutineRepository()
const getRoutines = new GetRoutines(routineRepository)
const deleteRoutine = new DeleteRoutine(routineRepository)
const validateRoutine = new ValidateRoutine(createRoutineValidationRepository())
const routineAssignmentRepository = createRoutineAssignmentRepository()
const getClientEnrollments = new GetClientEnrollments(routineAssignmentRepository)
const getRoutineAssignmentRequests = new GetRoutineAssignmentRequests(
  routineAssignmentRepository,
)
const rejectRoutineAssignmentRequest = new RejectRoutineAssignmentRequest(
  routineAssignmentRepository,
)
const assignRoutine = new AssignRoutine(routineAssignmentRepository)
const adjustmentRequestRepository = createAdjustmentRequestRepository()
const getOpenAdjustmentRequests = new GetOpenAdjustmentRequests(
  adjustmentRequestRepository,
)

type ProgressReportFilters = {
  clientId: number
  programId: number
  routineId: number
}

/**
 * ViewModel del panel del entrenador.
 *
 * Centraliza la carga de datos, el estado de la interfaz y las acciones que
 * modifican programas, rutinas, clientes y solicitudes de ajuste.
 */
export function useTrainerDashboard() {
  const { session, logout } = useAuthSession()
  const trainerProfile = useTrainerProfile(session?.user.idUser ?? 0)
  const { loadProfile: loadTrainerProfile } = trainerProfile
  const isHeadTrainer = session?.user.role === 'HEAD_TRAINER'

  const [section, setSection] = useState<TrainerSection>('overview')
  const [exercises, setExercises] = useState<Exercise[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [muscleGroups, setMuscleGroups] = useState<MuscleGroup[]>([])
  const [programs, setPrograms] = useState<TrainingProgramSummary[]>([])
  const [routines, setRoutines] = useState<RoutineSummary[]>([])
  const [routineSearchTerm, setRoutineSearchTerm] = useState('')
  const [progressReportFilters, setProgressReportFilters] =
    useState<ProgressReportFilters | null>(null)
  const [exerciseLoading, setExerciseLoading] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [enrollments, setEnrollments] = useState<ClientProgramEnrollment[]>([])
  const [routineRequests, setRoutineRequests] = useState<RoutineAssignmentRequest[]>([])
  const [adjustmentRequests, setAdjustmentRequests] = useState<RoutineAdjustmentRequest[]>([])
  const [adjustmentRequestMap, setAdjustmentRequestMap] = useState<Record<number, number>>({})

  const pendingRoutines = pendingRoutinesToValidate(routines, programs)

  const pendingAssignments = pendingClientAssignments(enrollments)

  const pendingCorrections =
    adjustmentRequests.length +
    rejectedRoutinesToCorrect(routines, session?.user.idUser ?? 0).length

  const generablePrograms = programs.filter((program) => program.canGenerate)

  const attendedProgramList = programs.filter(attendsProgram)
  const attendedPrograms = attendedProgramList.length

  const approvedCreatedRoutines = routines.filter(
    (routine) =>
      routine.idCreator === session?.user.idUser && routine.validationStatus === 'Aprobada',
  ).length

  // Se deriva de las inscripciones y solicitudes ya cargadas: asignar o rechazar
  // desde cualquier sección actualiza el resumen sin otra petición.
  const clientSummary = summarizeClientActivity(
    enrollments,
    routineRequests.map((request) => request.clientId),
    session?.user.idUser ?? 0,
  )

  useEffect(() => {
    let isMounted = true

    Promise.all([
      getExercises.execute(),
      getMuscleGroups.execute(),
      getPrograms.execute(session?.user.idUser),
      getRoutines.execute(),
      getClientEnrollments.execute(),
      getRoutineAssignmentRequests.execute(),
      getOpenAdjustmentRequests.execute(session?.user.idUser ?? 0),
      loadTrainerProfile().catch(() => null),
    ])
      .then(([exerciseList, groups, programList, routineList, enrollmentList, requestList, adjustmentRequestList]) => {
        if (!isMounted) return
        setExercises(exerciseList)
        setMuscleGroups(groups)
        setPrograms(programList)
        setRoutines(routineList)
        setEnrollments(enrollmentList)
        setRoutineRequests(requestList)
        setAdjustmentRequests(adjustmentRequestList)
        setExerciseLoading(false)
      })
      .catch(() => {
        if (isMounted) {
          setLoadError('No se pudo cargar la información del panel, del banco de ejercicios, de los programas, de las rutinas o de los clientes.')
          setExerciseLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [loadTrainerProfile, session?.user.idUser])

  const selectSection = (nextSection: TrainerSection) => {
    // La búsqueda predeterminada de rutinas solo dura la entrada desde un programa.
    if (section === 'routines' && nextSection !== 'routines') {
      setRoutineSearchTerm('')
    }
    // El filtro de progreso solo dura la entrada desde la lista de clientes.
    if (section === 'reports' && nextSection !== 'reports') {
      setProgressReportFilters(null)
    }
    setSection(nextSection)
    setMobileMenuOpen(false)
  }

  const openMobileMenu = () => setMobileMenuOpen(true)
  const closeMobileMenu = () => setMobileMenuOpen(false)

  const viewProgramRoutines = (programName: string) => {
    setRoutineSearchTerm(programName)
    selectSection('routines')
  }

  const viewClientProgress = (
    clientId: number,
    programId: number,
    routineId: number,
  ) => {
    setProgressReportFilters({ clientId, programId, routineId })
    selectSection('reports')
  }

  const decideRoutine = async (input: RoutineValidationInput) => {
    await validateRoutine.execute(input)
    setRoutines((current) =>
      current.map((routine) =>
        routine.id === input.routineId
          ? {
              ...routine,
              validationStatus: input.decision === 'approve' ? 'Aprobada' : 'Rechazada',
              validationObservations:
                input.decision === 'reject' ? input.observations : null,
            }
          : routine,
      ),
    )

    // Si se aprueba una rutina que nació de una solicitud de ajuste, se aplica
    // la solicitud: pasa a Aplicado, registra Es_Modificacion y reemplaza la
    // asignación vieja por la nueva rutina.
    if (input.decision === 'approve') {
      const adjustmentRequestId = adjustmentRequestMap[input.routineId]
      if (adjustmentRequestId !== undefined) {
        await adjustmentRequestRepository.applyAdjustment(
          adjustmentRequestId,
          input.routineId,
        )
        setAdjustmentRequestMap((current) => {
          const rest = { ...current }
          delete rest[input.routineId]
          return rest
        })
      }
    }

    await refreshAdjustmentRequests()
  }

  /** Elimina una rutina y la retira del listado sin recargar la página. */
  const handleDeleteRoutine = async (routineId: number) => {
    await deleteRoutine.execute(routineId)
    setRoutines((current) => current.filter((routine) => routine.id !== routineId))
  }

  /** Vuelve a cargar rutinas y programas tras generar una, para que se vean
   *  sin recargar la página en Programas, Rutinas y Validación. */
  const refreshAfterGenerate = async () => {
    const [programList, routineList, adjustmentRequestList] = await Promise.all([
      getPrograms.execute(session?.user.idUser),
      getRoutines.execute(),
      getOpenAdjustmentRequests.execute(session?.user.idUser ?? 0),
    ])
    setPrograms(programList)
    setRoutines(routineList)
    setAdjustmentRequests(adjustmentRequestList)
  }

  /** Vuelve a cargar solo las solicitudes de ajuste, para que una solicitud
   *  aplicada al aprobar la rutina ajustada deje de aparecer en Correcciones. */
  const refreshAdjustmentRequests = async () => {
    const adjustmentRequestList = await getOpenAdjustmentRequests.execute(
      session?.user.idUser ?? 0,
    )
    setAdjustmentRequests(adjustmentRequestList)
  }

  const handleCorrectionSaved = async () => {
    await refreshAfterGenerate()
  }

  /** Registra el vínculo entre una rutina ajustada recién creada y la
   *  solicitud de ajuste que la originó, para poder aplicar la solicitud
   *  cuando la rutina se apruebe. */
  const registerAdjustmentMapping = (
    routineId: number,
    adjustmentRequestId: number,
  ) => {
    setAdjustmentRequestMap((current) => ({
      ...current,
      [routineId]: adjustmentRequestId,
    }))
  }

  /** Asigna la rutina, retira la solicitud y actualiza su inscripción. */
  const assignRoutineToClient = async (input: AssignRoutineInput) => {
    await assignRoutine.execute(input)
    const routine = routines.find((item) => item.id === input.routineId)
    // La asignación recién creada queda activa y a nombre del creador de la rutina.
    const assignedRoutine = {
      id: input.routineId,
      idCreator: routine?.idCreator ?? session?.user.idUser ?? 0,
      assignmentState: 'Activo',
    }

    setRoutineRequests((current) =>
      current.filter(
        (request) =>
          !(request.clientId === input.clientId && request.routineId === input.routineId),
      ),
    )
    setEnrollments((current) =>
      current.map((enrollment) =>
        enrollment.clientId === input.clientId && enrollment.programId === input.programId
          ? {
              ...enrollment,
              routines: enrollment.routines.some(
                (item) => item.id === input.routineId,
              )
                ? enrollment.routines
                : [...enrollment.routines, assignedRoutine],
            }
          : enrollment,
      ),
    )
  }

  /** Rechaza una solicitud y la retira del listado. */
  const rejectRoutineRequest = async (requestId: number) => {
    await rejectRoutineAssignmentRequest.execute(requestId)
    setRoutineRequests((current) =>
      current.filter((request) => request.id !== requestId),
    )
  }

  /** Registra el ejercicio mediante el adaptador seleccionado (mock o HTTP). */
  const addExercise = async (input: CreateExerciseInput) => {
    const exercise = await createExercise.execute(input)
    setExercises((current) => (current ? [...current, exercise] : current))
  }

  /** Desactiva la cuenta del entrenador y cierra su sesión. */
  const handleDeactivateTrainerAccount = async () => {
    await trainerProfile.deactivateAccount()
    logout()
  }

  return {
    session,
    logout,
    trainerProfile,
    isHeadTrainer,
    section,
    selectSection,
    exercises,
    muscleGroups,
    exerciseLoading,
    programs,
    routines,
    enrollments,
    routineRequests,
    adjustmentRequests,
    routineSearchTerm,
    progressReportFilters,
    loadError,
    mobileMenuOpen,
    openMobileMenu,
    closeMobileMenu,
    viewProgramRoutines,
    viewClientProgress,
    pendingRoutines,
    pendingAssignments,
    pendingCorrections,
    generablePrograms,
    attendedProgramList,
    attendedPrograms,
    approvedCreatedRoutines,
    clientSummary,
    decideRoutine,
    handleDeleteRoutine,
    refreshAfterGenerate,
    handleCorrectionSaved,
    registerAdjustmentMapping,
    assignRoutineToClient,
    rejectRoutineRequest,
    addExercise,
    handleDeactivateTrainerAccount,
  }
}
