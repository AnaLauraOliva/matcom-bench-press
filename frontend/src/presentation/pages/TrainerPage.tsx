
import { useEffect, useState } from 'react'
import { Menu } from 'lucide-react'

import { GetOpenAdjustmentRequests } from '../../application/use-cases/adjustments/GetOpenAdjustmentRequests'
import { AssignRoutine } from '../../application/use-cases/clients/AssignRoutine'
import { GetClientEnrollments } from '../../application/use-cases/clients/GetClientEnrollments'
import { GetRoutineAssignmentRequests } from '../../application/use-cases/clients/GetRoutineAssignmentRequests'
import { RejectRoutineAssignmentRequest } from '../../application/use-cases/clients/RejectRoutineAssignmentRequest'
import { CreateExercise } from '../../application/use-cases/exercises/CreateExercise'
import { GetExercises } from '../../application/use-cases/exercises/GetExercises'
import { GetMuscleGroups } from '../../application/use-cases/exercises/GetMuscleGroups'
import { GetPrograms } from '../../application/use-cases/programs/GetPrograms'
import { GetRoutines } from '../../application/use-cases/routines/GetRoutines'
import { DeleteRoutine } from '../../application/use-cases/routines/DeleteRoutine'
import { ValidateRoutine } from '../../application/use-cases/routines/ValidateRoutine'
import { createAdjustmentRequestRepository } from '../../infrastructure/repositories/adjustmentRequestRepositoryFactory'
import { createExerciseRepository } from '../../infrastructure/repositories/exerciseRepositoryFactory'
import { createProgramRepository } from '../../infrastructure/repositories/programRepositoryFactory'
import { createRoutineAssignmentRepository } from '../../infrastructure/repositories/routineAssignmentRepositoryFactory'
import { createRoutineRepository } from '../../infrastructure/repositories/routineRepositoryFactory'
import { createRoutineValidationRepository } from '../../infrastructure/repositories/routineValidationRepositoryFactory'
import type { AssignRoutineInput } from '../../application/ports/RoutineAssignmentRepository'
import {
  pendingClientAssignments,
  type ClientProgramEnrollment,
  type RoutineAssignmentRequest,
} from '../../domain/entities/ClientAssignment'
import { summarizeClientActivity } from '../../domain/entities/TrainerDashboard'
import type { RoutineAdjustmentRequest } from '../../domain/entities/RoutineAdjustmentRequest'
import { attendsProgram, type TrainingProgramSummary } from '../../domain/entities/TrainingProgram'
import {
  pendingRoutinesToValidate,
  rejectedRoutinesToCorrect,
  type RoutineSummary,
  type RoutineValidationInput,
} from '../../domain/entities/Routine'
import type { CreateExerciseInput, Exercise, MuscleGroup } from '../../domain/entities/Exercise'
import { useAuthSession } from '../contexts/useAuthSession'
import { useTrainerProfile } from '../hooks/useTrainerProfile'

import PageLayout from '../components/layout/PageLayout'
import TrainerSidebar from '../components/trainer/TrainerSidebar'
import type { TrainerSection } from '../components/trainer/trainerNavigation'
import OverviewSection from '../components/trainer/OverviewSection'
import ProgramsSection from '../components/trainer/ProgramsSection'
import ExercisesSection from '../components/trainer/ExercisesSection'
import GenerateSection from '../components/trainer/GenerateSection'
import RoutinesSection from '../components/trainer/RoutinesSection'
import ClientsSection from '../components/trainer/ClientsSection'
import CorrectionsSection from '../components/trainer/CorrectionsSection'
import ReportsSection from '../components/trainer/ReportsSection'
import ReviewSection from '../components/trainer/ReviewSection'
import TrainerProfileSection from '../components/trainer/TrainerProfileSection'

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

/**
 * Muestra el panel de trabajo común a entrenadores y jefes de sala.
 * Las funciones de supervisión se habilitan exclusivamente para HEAD_TRAINER.
 */
function TrainerPage() {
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
  const [progressReportFilters, setProgressReportFilters] = useState<{
    clientId: number
    programId: number
    routineId: number
  } | null>(null)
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

  const attendedPrograms = programs.filter(attendsProgram).length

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

  const pageTitles: Record<TrainerSection, { title: string; description: string }> = {
    profile: {
      title: 'Mi perfil',
      description: 'Consulta tus datos personales, tu especialidad y los programas que atiendes.',
    },
    overview: {
      title: 'Resumen',
      description: 'Aquí tienes un vistazo general de tu actividad.',
    },
    programs: {
      title: 'Programas de entrenamiento',
      description: 'Consulta los programas del gimnasio y sus datos.',
    },
    exercises: {
      title: 'Banco de ejercicios',
      description: 'Consulta los ejercicios disponibles para crear tus rutinas.',
    },
    generate: {
      title: 'Generar rutina',
      description: 'Define los criterios para confeccionar una nueva rutina.',
    },
    routines: {
      title: 'Rutinas',
      description: 'Consulta las rutinas creadas para tus programas de entrenamiento.',
    },
    corrections: {
      title: 'Correcciones',
      description: 'Atiende las rutinas rechazadas por un jefe de sala y las solicitudes de ajuste de tus clientes.',
    },
    clients: {
      title: 'Clientes',
      description: 'Consulta los clientes inscritos en tus programas, asigna rutinas aprobadas y atiende las solicitudes de rutina.',
    },
    reports: {
      title: 'Reportes',
      description: 'Consulta el progreso de tus clientes y los reportes de tus programas.',
    },
    review: {
      title: 'Validación de rutinas',
      description: 'Revisa las rutinas pendientes de aprobación de tus programas autorizados.',
    },
  }

  const title = pageTitles[section]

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

  return (
    <PageLayout
      header={
        <>
          <div className="flex items-center gap-3">
            <button
              aria-label="Abrir menú"
              className="rounded-lg p-2 text-[#52716d] hover:bg-[#f1f7f6]"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={21} />
            </button>
            <div>
              <p className="text-xs font-medium text-[#8aa09d]">Panel del entrenador</p>
              <p className="text-sm font-bold text-[#315652] sm:text-base">{title.title}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-[#edf7f5] px-3 py-1.5 text-xs font-semibold text-[#08796f] sm:inline-flex">
              {isHeadTrainer ? 'Jefe de sala' : 'Entrenador'}
            </span>
            <div className="grid size-9 place-items-center rounded-full bg-[#004c4c] text-sm font-bold text-white">
              {session?.user.name.slice(0, 1).toUpperCase() ?? 'E'}
            </div>
          </div>
        </>
      }
      footer={
        <footer className="mx-auto mt-12 flex max-w-360 flex-wrap items-center justify-between gap-3 border-t border-[#e4ecea] px-5 pb-6 pt-5 text-xs text-[#91a29f] sm:px-8 lg:px-10">
          <span>© 2026 MatCom Bench Press · Plataforma de gestión de entrenamiento</span>
          <span>Panel de trabajo</span>
        </footer>
      }
    >
      <div className="flex min-h-screen">
        <TrainerSidebar
          section={section}
          isMenuOpen={mobileMenuOpen}
          onSelectSection={selectSection}
          onCloseMenu={() => setMobileMenuOpen(false)}
          isHeadTrainer={isHeadTrainer}
          pendingReviews={pendingRoutines.length}
          pendingCorrections={pendingCorrections}
          session={session}
          logout={logout}
        />

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-360 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">

            <p className="mb-2 text-xs font-bold uppercase tracking-[1.6px] text-[#00a699]">
              {section === 'review' ? 'Control de calidad' : 'Tu espacio de trabajo'}
            </p>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#124744] sm:text-[30px]">
                  {section === 'overview' ? `¡Hola, ${session?.user.name.split(' ')[0] ?? 'entrenador'}!` : title.title}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#718783]">{title.description}</p>
              </div>
            </div>

            {loadError && (
              <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {loadError}
              </div>
            )}

            {!exercises ? (
              <div role={loadError ? 'alert' : undefined} className="rounded-2xl border border-[#e3ecea] bg-white p-8 text-sm text-[#718783]">
                {loadError ? 'No se pudo cargar el panel. Revisa la conexión con el servidor e inténtalo de nuevo.' : 'Cargando información del panel…'}
              </div>
            ) : (
              <>
                {section === 'profile' && (
                  <TrainerProfileSection
                    profile={trainerProfile.profile}
                    programs={programs.filter(attendsProgram)}
                    isUpdating={trainerProfile.isUpdating}
                    isDeactivating={trainerProfile.isDeactivating}
                    profileError={trainerProfile.profileError}
                    profileSuccess={trainerProfile.profileSuccess}
                    onUpdateProfile={trainerProfile.updateProfile}
                    onDeactivateAccount={handleDeactivateTrainerAccount}
                    onClearFeedback={trainerProfile.clearFeedback}
                  />
                )}

                {section === 'overview' && (
                  <OverviewSection
                    summary={clientSummary}
                    isHeadTrainer={isHeadTrainer}
                    onNavigate={selectSection}
                    pendingReviews={pendingRoutines.length}
                    attendedPrograms={attendedPrograms}
                    approvedCreatedRoutines={approvedCreatedRoutines}
                  />
                )}

                {section === 'programs' && (
                  <ProgramsSection
                    programs={programs}
                    onViewRoutines={(programName) => {
                      setRoutineSearchTerm(programName)
                      selectSection('routines')
                    }}
                  />
                )}

                {section === 'exercises' && (
                  <ExercisesSection
                    exercises={exercises}
                    muscleGroups={muscleGroups}
                    isLoading={exerciseLoading}
                    onAddExercise={addExercise}
                  />
                )}

                {section === 'generate' && (
                  <GenerateSection
                    programs={generablePrograms}
                    exercises={exercises}
                    muscleGroups={muscleGroups}
                    onGenerated={refreshAfterGenerate}
                  />
                )}

                {section === 'routines' && (
                  <RoutinesSection
                    routines={routines}
                    creatorId={session?.user.idUser ?? 0}
                    isHeadTrainer={isHeadTrainer}
                    programs={programs}
                    initialSearch={routineSearchTerm}
                    onDelete={handleDeleteRoutine}
                  />
                )}

                {section === 'clients' && (
                  <ClientsSection
                    assignments={pendingAssignments}
                    enrollments={enrollments}
                    programs={programs}
                    routines={routines}
                    requests={routineRequests}
                    onAssign={assignRoutineToClient}
                    onReject={rejectRoutineRequest}
                    onViewProgress={(clientId, programId, routineId) => {
                      setProgressReportFilters({ clientId, programId, routineId })
                      selectSection('reports')
                    }}
                  />
                )}

                {section === 'corrections' && (
                  <CorrectionsSection
                    routines={routines}
                    creatorId={session?.user.idUser ?? 0}
                    requests={adjustmentRequests}
                    enrollments={enrollments}
                    programs={programs}
                    exercises={exercises ?? []}
                    onCorrect={handleCorrectionSaved}
                    onAdjustmentMappingSaved={registerAdjustmentMapping}
                  />
                )}

                {section === 'reports' && (
                  <ReportsSection
                    enrollments={enrollments}
                    programs={programs}
                    routines={routines}
                    initialFilters={progressReportFilters ?? undefined}
                  />
                )}

                {section === 'review' && isHeadTrainer && (
                  <ReviewSection
                    routines={pendingRoutines}
                    creatorId={session?.user.idUser ?? 0}
                    onDecide={decideRoutine}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </PageLayout>
  )
}

export default TrainerPage
