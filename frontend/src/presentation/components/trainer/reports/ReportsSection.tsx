import { useEffect, useMemo, useState } from 'react'
import { BarChart3 } from 'lucide-react'

import type { UserRole } from '../../../../application/dtos/auth'
import { GetClientProgressReport } from '../../../../application/use-cases/clients/GetClientProgressReport'
import type { ClientProgramEnrollment } from '../../../../domain/entities/ClientAssignment'
import type { ClientProgressReport } from '../../../../domain/entities/ClientTraining'
import type { RoutineSummary } from '../../../../domain/entities/Routine'
import {
  attendsProgram,
  type TrainingProgramSummary,
} from '../../../../domain/entities/TrainingProgram'
import { createClientRepository } from '../../../../infrastructure/repositories/clients/clientRepositoryFactory'

import {
  ClientProgressReportView,
  type ProgressReportFilters,
} from '../../common/ClientProgressReportView'
import CustomSelect from '../../common/CustomSelect'
import SectionCard from '../../common/SectionCard'
import SectionTabs from '../../common/SectionTabs'
import GeneratedRoutinesReport from '../../reports/GeneratedRoutinesReport'
import PopularExercisesReport from '../../reports/PopularExercisesReport'
import RoutineComparisonReport from '../../reports/RoutineComparisonReport'
import ValidatedRoutinesReport from '../../reports/ValidatedRoutinesReport'

const clientRepository = createClientRepository()
const getClientProgressReport = new GetClientProgressReport(clientRepository)

const PLACEHOLDER_TABS = [
  { id: 'performance', label: 'Análisis de rendimiento' },
] as const

const TABS = [
  { id: 'progress', label: 'Progreso de clientes' },
  { id: 'generated', label: 'Rutinas generadas' },
  { id: 'popular', label: 'Ejercicios populares' },
  { id: 'validation', label: 'Validación' },
  { id: 'comparison', label: 'Comparación de rutinas' },
  { id: 'performance', label: 'Análisis de rendimiento' },
] as const

type ReportsTab = (typeof TABS)[number]['id']

/**
 * Agrupa los reportes del entrenador en subsecciones. Progreso consulta un
 * cliente dentro de los programas que el entrenador atiende, Rutinas generadas
 * usa esos mismos programas, Ejercicios populares y Comparación de rutinas se
 * limitan según el rol, Validación muestra las validaciones propias del jefe
 * de sala y Análisis de rendimiento queda como marcador de próxima funcionalidad.
 */
function ReportsSection({
  enrollments,
  programs,
  routines,
  initialFilters,
  viewer,
}: {
  enrollments: ClientProgramEnrollment[]
  programs: TrainingProgramSummary[]
  routines: RoutineSummary[]
  /** Cliente, programa y rutina con los que abrir el reporte de progreso. */
  initialFilters?: { clientId: number; programId: number; routineId: number }
  /** Usuario autenticado; decide si puede ver sus validaciones. */
  viewer: { id: number; name: string; role: UserRole }
}) {
  const canViewValidations = viewer.role === 'HEAD_TRAINER'
  const visibleTabs = canViewValidations
    ? TABS
    : TABS.filter((tab) => tab.id !== 'validation')
  const [activeTab, setActiveTab] = useState<ReportsTab>('progress')
  const [selectedClientId, setSelectedClientId] = useState<number | undefined>(
    initialFilters?.clientId,
  )
  const [selectedProgramId, setSelectedProgramId] = useState<number | undefined>(
    initialFilters?.programId,
  )
  const [selectedRoutineId, setSelectedRoutineId] = useState<number | undefined>(
    initialFilters?.routineId,
  )
  const [loaded, setLoaded] = useState<{
    key: string
    report: ClientProgressReport | null
    error: string | null
  } | null>(null)

  const attendedPrograms = useMemo(
    () => programs.filter(attendsProgram),
    [programs],
  )

  const popularPrograms = useMemo(() => {
    if (viewer.role === 'ADMIN') return programs
    if (viewer.role === 'HEAD_TRAINER') return programs.filter(attendsProgram)
    return programs.filter((program) => program.canGenerate)
  }, [programs, viewer.role])

  const popularProgramScopeMessage =
    viewer.role === 'ADMIN'
      ? undefined
      : viewer.role === 'HEAD_TRAINER'
        ? 'Solo puedes ver los ejercicios populares de los programas que atiendes.'
        : 'Solo puedes ver los ejercicios populares de los programas que puedes generar.'

  const comparisonPrograms = useMemo(() => {
    if (viewer.role === 'ADMIN') return programs
    if (viewer.role === 'HEAD_TRAINER') {
      return programs.filter(
        (program) => program.canGenerate || program.canValidate,
      )
    }
    return programs.filter((program) => program.canGenerate)
  }, [programs, viewer.role])

  const comparisonProgramScopeMessage =
    viewer.role === 'ADMIN'
      ? undefined
      : viewer.role === 'HEAD_TRAINER'
        ? 'Solo puedes comparar rutinas de los programas que puedes generar o validar.'
        : 'Solo puedes comparar rutinas de los programas que puedes generar.'

  const attendedProgramIds = useMemo(
    () => new Set(attendedPrograms.map((program) => program.id)),
    [attendedPrograms],
  )

  const clients = useMemo(() => {
    const byId = new Map<number, string>()
    for (const enrollment of enrollments) {
      if (
        attendedProgramIds.has(enrollment.programId) &&
        !byId.has(enrollment.clientId)
      ) {
        byId.set(enrollment.clientId, enrollment.clientName)
      }
    }

    return [...byId]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [attendedProgramIds, enrollments])

  const activeClientId = selectedClientId ?? clients[0]?.id
  const activeClientName =
    clients.find((client) => client.id === activeClientId)?.name ?? ''

  // La clave identifica la consulta cargada; si cambia, el reporte se recarga.
  const reportKey = [
    activeClientId ?? 'none',
    selectedProgramId ?? '',
    selectedRoutineId ?? '',
  ].join('|')
  const isLoading = activeClientId !== undefined && loaded?.key !== reportKey
  const report = isLoading ? null : (loaded?.report ?? null)
  const loadError = isLoading ? null : (loaded?.error ?? null)

  const clientEnrollments = useMemo(
    () =>
      enrollments.filter(
        (enrollment) =>
          enrollment.clientId === activeClientId &&
          attendedProgramIds.has(enrollment.programId),
      ),
    [activeClientId, attendedProgramIds, enrollments],
  )

  const programOptions = useMemo(() => {
    const byId = new Map<number, string>()
    for (const enrollment of clientEnrollments) {
      byId.set(enrollment.programId, enrollment.programName)
    }

    return [...byId]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [clientEnrollments])

  const routineOptions = useMemo(() => {
    const routinesById = new Map(routines.map((routine) => [routine.id, routine]))
    const byId = new Map<number, string>()

    for (const enrollment of clientEnrollments) {
      for (const assigned of enrollment.routines) {
        const routine = routinesById.get(assigned.id)
        if (routine?.programNames.includes(enrollment.programName)) {
          byId.set(routine.id, routine.name)
        }
      }
    }

    return [...byId]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [clientEnrollments, routines])

  useEffect(() => {
    if (activeClientId === undefined) return

    let isMounted = true

    getClientProgressReport
      .execute(activeClientId, selectedProgramId, selectedRoutineId)
      .then((loadedReport) => {
        if (isMounted) {
          setLoaded({ key: reportKey, report: loadedReport, error: null })
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoaded({
            key: reportKey,
            report: null,
            error: 'No se pudo cargar el reporte de progreso.',
          })
        }
      })

    return () => {
      isMounted = false
    }
  }, [activeClientId, selectedProgramId, selectedRoutineId, reportKey])

  /** Cambia de cliente y descarta los filtros del cliente anterior. */
  const selectClient = (value: string) => {
    setSelectedClientId(Number(value))
    setSelectedProgramId(undefined)
    setSelectedRoutineId(undefined)
  }

  const handleFilterChange = (filters: ProgressReportFilters) => {
    setSelectedProgramId(filters.programId)
    setSelectedRoutineId(filters.routineId)
  }

  const handleDownloadPdf = async (): Promise<void> => {
    if (
      activeClientId === undefined ||
      !clientRepository.downloadProgressReportPdf
    ) {
      window.print()
      return
    }

    await clientRepository.downloadProgressReportPdf(
      activeClientId,
      selectedProgramId,
      selectedRoutineId,
      undefined,
      undefined,
      `MatCom-Progreso-${activeClientName}`,
    )
  }

  return (
    <div className="space-y-6">
      <SectionTabs
        tabs={visibleTabs}
        activeId={activeTab}
        ariaLabel="Subsecciones de reportes"
        idPrefix="reports"
        onChange={setActiveTab}
      />

      <div
        role="tabpanel"
        id="reports-panel-progress"
        aria-labelledby="reports-tab-progress"
        hidden={activeTab !== 'progress'}
      >
        {clients.length === 0 ? (
          <SectionCard>
            <p className="py-8 text-center text-sm text-[#91a29f]">
              No tienes clientes inscritos en tus programas de entrenamiento.
            </p>
          </SectionCard>
        ) : (
          <div className="space-y-6">
            <SectionCard>
              <div className="max-w-xs text-xs font-semibold text-[#52716d]">
                <span className="mb-2 block">Cliente</span>
                <CustomSelect
                  value={String(activeClientId ?? '')}
                  options={clients.map((client) => ({
                    value: String(client.id),
                    label: client.name,
                  }))}
                  placeholder="Elige un cliente"
                  ariaLabel="Cliente del reporte de progreso"
                  onChange={selectClient}
                />
              </div>
            </SectionCard>

            {loadError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {loadError}
              </div>
            )}

            <ClientProgressReportView
              clientName={activeClientName}
              programs={programOptions}
              routines={routineOptions}
              report={report}
              selectedProgramId={selectedProgramId}
              selectedRoutineId={selectedRoutineId}
              isLoading={isLoading}
              onFilterChange={handleFilterChange}
              onDownloadPdf={handleDownloadPdf}
            />
          </div>
        )}
      </div>

      <div
        role="tabpanel"
        id="reports-panel-generated"
        aria-labelledby="reports-tab-generated"
        hidden={activeTab !== 'generated'}
      >
        {activeTab === 'generated' && (
          <GeneratedRoutinesReport
            programs={attendedPrograms}
            programScopeMessage="Solo puedes ver las rutinas generadas de los programas que atiendes."
          />
        )}
      </div>

      <div
        role="tabpanel"
        id="reports-panel-popular"
        aria-labelledby="reports-tab-popular"
        hidden={activeTab !== 'popular'}
      >
        {activeTab === 'popular' && (
          <PopularExercisesReport
            programs={popularPrograms}
            programScopeMessage={popularProgramScopeMessage}
          />
        )}
      </div>

      {canViewValidations && (
        <div
          role="tabpanel"
          id="reports-panel-validation"
          aria-labelledby="reports-tab-validation"
          hidden={activeTab !== 'validation'}
        >
          {activeTab === 'validation' && (
            <ValidatedRoutinesReport
              mode="own"
              validator={{ id: viewer.id, name: viewer.name }}
              notice="Estas son tus propias validaciones."
            />
          )}
        </div>
      )}

      <div
        role="tabpanel"
        id="reports-panel-comparison"
        aria-labelledby="reports-tab-comparison"
        hidden={activeTab !== 'comparison'}
      >
        {activeTab === 'comparison' && (
          <RoutineComparisonReport
            programs={comparisonPrograms}
            programScopeMessage={comparisonProgramScopeMessage}
          />
        )}
      </div>

      {PLACEHOLDER_TABS.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`reports-panel-${tab.id}`}
          aria-labelledby={`reports-tab-${tab.id}`}
          hidden={activeTab !== tab.id}
        >
          <section className="rounded-2xl border border-[#e3ecea] bg-white p-8 sm:p-10">
            <div className="mx-auto max-w-lg py-8 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eaf5f3] text-[#008d82]">
                <BarChart3 size={26} />
              </span>
              <h2 className="mt-5 text-xl font-bold text-[#214c48]">{tab.label}</h2>
              <p className="mt-2 text-sm leading-6 text-[#829693]">
                Esta subsección estará disponible próximamente.
              </p>
            </div>
          </section>
        </div>
      ))}
    </div>
  )
}

export default ReportsSection