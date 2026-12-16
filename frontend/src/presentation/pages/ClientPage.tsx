import { useAuthSession } from '../contexts/useAuthSession'
import { useClientDashboard } from '../hooks/useClientDashboard'
import BackendIntegrationNotice from '../components/development/BackendIntegrationNotice'
import ClientExercisesSection from '../components/client/ClientExercisesSection'
import ClientLayout from '../components/client/ClientLayout'
import ClientOverview from '../components/client/ClientOverview'
import ClientProfileSection from '../components/client/ClientProfileSection'
import ClientProgramsSection from '../components/client/ClientProgramsSection'
import ClientRoutines from '../components/client/ClientRoutines'
import ClientSessions from '../components/client/ClientSessions'
import type { ClientSection } from '../components/client/clientNavigation'
import type { ClientProgressReport } from '../../domain/entities/ClientTraining'

const PAGE_TITLES: Record<
  ClientSection,
  { title: string; description: string }
> = {
  overview: {
    title: 'Resumen',
    description:
      'Consulta tu rutina activa, tu progreso reciente y tus programas vigentes.',
  },
  programs: {
    title: 'Programas de entrenamiento',
    description:
      'Consulta los programas disponibles en el gimnasio, filtra tus inscripciones y gestiona solicitudes.',
  },
  routines: {
    title: 'Mis rutinas',
    description:
      'Revisa los bloques de entrenamiento en tiempo real, solicita nuevas rutinas o pide un ajuste.',
  },
  exercises: {
    title: 'Banco de ejercicios',
    description:
      'Explora los ejercicios disponibles por tipo, intensidad o grupo muscular y consulta su ejecución.',
  },
  sessions: {
    title: 'Sesiones y reportes',
    description:
      'Registra tus sesiones ejecutadas, analiza tu desempeño y exporta reportes en PDF.',
  },
  profile: {
    title: 'Mi perfil',
    description:
      'Administra tus datos personales, sede, contraseña y programas inscritos.',
  },
}

/**
 * Panel principal del cliente.
 * Delega el estado y la orquestación al ViewModel `useClientDashboard` (MVVM).
 */
function ClientPage() {
  const { session, logout } = useAuthSession()
  const userId = session?.user.idUser ?? 0

  const {
    section,
    setSection,
    gymPrograms,
    enrollmentRequests,
    availableRoutines,
    routineAssignmentRequests,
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
  } = useClientDashboard(userId)

  const pageMeta = PAGE_TITLES[section]
  const displayName =
    profileState.profile?.name ?? session?.user.name ?? 'Cliente'

  const pendingAdjustmentsCount = adjustmentRequests.filter(
    (request) =>
      request.state === 'Pendiente' || request.state === 'En revisión',
  ).length

  const handleDeactivateAccount = async () => {
    await profileState.deactivateAccount()
    logout()
  }

  // Valores por defecto para funcionalidades aún no expuestas por el ViewModel.
  const abandonmentReport: ClientProgressReport | null = null
  const selectedDateFrom: string | undefined = undefined
  const selectedDateTo: string | undefined = undefined

  return (
    <ClientLayout
      section={section}
      onSelectSection={setSection}
      userName={displayName}
      locationName={profileState.profile?.location.name}
      activeRoutineName={activeRoutine?.name}
      pendingAdjustmentsCount={pendingAdjustmentsCount}
      pageTitle={pageMeta.title}
      pageSubtitle={pageMeta.description}
      onLogout={logout}
    >
      {import.meta.env.VITE_USE_MOCK === 'true' && (
        <div className="print:hidden">
          <BackendIntegrationNotice />
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {loadError}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-[#e3ecea] bg-white p-8 text-sm text-[#718783]">
          Cargando tu espacio de entrenamiento…
        </div>
      ) : (
        <>
          {section === 'overview' && (
            <ClientOverview
              profile={profileState.profile}
              activeRoutine={activeRoutine}
              sessions={sessions}
              progressReport={progressReport}
              pendingAdjustmentsCount={pendingAdjustmentsCount}
              onNavigate={setSection}
            />
          )}

          {section === 'programs' && (
            <ClientProgramsSection
              gymPrograms={gymPrograms}
              enrolledPrograms={profileState.profile?.enrolledPrograms ?? []}
              enrollmentRequests={enrollmentRequests}
              isSubmittingRequest={isSubmittingProgramRequest}
              onRequestProgramChange={requestProgramChange}
              onCancelEnrollmentRequest={cancelProgramRequest}
            />
          )}

          {section === 'routines' && (
            <ClientRoutines
              routines={routines}
              enrolledPrograms={profileState.profile?.enrolledPrograms ?? []}
              availableRoutines={availableRoutines}
              routineAssignmentRequests={routineAssignmentRequests}
              trainersByRoutine={trainersByRoutine}
              adjustmentRequests={adjustmentRequests}
              isSubmittingAdjustment={isSubmittingAdjustment}
              isSubmittingRoutineRequest={isSubmittingRoutineRequest}
              isLoadingAvailableRoutines={isLoadingAvailableRoutines}
              onLoadTrainersForRoutine={loadTrainersForRoutine}
              onLoadAvailableRoutines={loadAvailableRoutines}
              onRequestRoutineAssignment={async (routineId) => {
                await requestRoutineAssignment(userId, routineId)
              }}
              onCancelRoutineAssignment={cancelRoutineAssignment}
              onRequestAdjustment={requestAdjustment}
              onCancelAdjustment={cancelAdjustment}
              onGoToSessions={() => setSection('sessions')}
            />
          )}

          {section === 'exercises' && (
            <ClientExercisesSection
              exercises={exercises}
              muscleGroups={muscleGroups}
            />
          )}

          {section === 'sessions' && (
            <ClientSessions
              clientName={displayName}
              routines={routines}
              sessions={sessions}
              enrolledPrograms={profileState.profile?.enrolledPrograms ?? []}
              progressReport={progressReport}
              abandonmentReport={abandonmentReport}
              selectedProgramId={selectedProgramId}
              selectedRoutineId={selectedRoutineId}
              selectedDateFrom={selectedDateFrom}
              selectedDateTo={selectedDateTo}
              isLoggingSession={isLoggingSession}
              onLogSession={logSession}
              onFilterProgress={filterProgress}
            />
          )}

          {section === 'profile' && (
            <ClientProfileSection
              profile={profileState.profile}
              locations={profileState.locations}
              isUpdating={profileState.isUpdating}
              isDeactivating={profileState.isDeactivating}
              profileError={profileState.profileError}
              profileSuccess={profileState.profileSuccess}
              onUpdateProfile={profileState.updateProfile}
              onDeactivateAccount={handleDeactivateAccount}
              onClearFeedback={profileState.clearFeedback}
            />
          )}
        </>
      )}
    </ClientLayout>
  )
}

export default ClientPage