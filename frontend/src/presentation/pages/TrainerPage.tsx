import { Menu } from 'lucide-react'

import { useTrainerDashboard } from '../hooks/useTrainerDashboard'
import PageLayout from '../components/layout/PageLayout'
import TrainerSidebar from '../components/trainer/shared/TrainerSidebar'
import type { TrainerSection } from '../components/trainer/shared/trainerNavigation'
import OverviewSection from '../components/trainer/overview/OverviewSection'
import ProgramsSection from '../components/trainer/programs/ProgramsSection'
import ExercisesSection from '../components/trainer/exercises/ExercisesSection'
import GenerateSection from '../components/trainer/generate/GenerateSection'
import RoutinesSection from '../components/trainer/routines/RoutinesSection'
import ClientsSection from '../components/trainer/clients/ClientsSection'
import CorrectionsSection from '../components/trainer/corrections/CorrectionsSection'
import ReportsSection from '../components/trainer/reports/ReportsSection'
import ReviewSection from '../components/trainer/review/ReviewSection'
import TrainerProfileSection from '../components/trainer/profile/TrainerProfileSection'

const PAGE_TITLES: Record<
  TrainerSection,
  { title: string; description: string }
> = {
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

/**
 * Muestra el panel de trabajo común a entrenadores y jefes de sala.
 * Las funciones de supervisión se habilitan exclusivamente para HEAD_TRAINER.
 */
function TrainerPage() {
  const {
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
  } = useTrainerDashboard()

  const title = PAGE_TITLES[section]

  return (
    <PageLayout
      header={
        <>
          <div className="flex items-center gap-3">
            <button
              aria-label="Abrir menú"
              className="rounded-lg p-2 text-[#52716d] hover:bg-[#f1f7f6]"
              onClick={openMobileMenu}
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
          onCloseMenu={closeMobileMenu}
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
                    programs={attendedProgramList}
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
                    onViewRoutines={viewProgramRoutines}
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
                    onViewProgress={viewClientProgress}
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
                    viewer={{
                      id: session?.user.idUser ?? 0,
                      name: session?.user.name ?? '',
                      role: session?.user.role ?? 'TRAINER',
                    }}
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
