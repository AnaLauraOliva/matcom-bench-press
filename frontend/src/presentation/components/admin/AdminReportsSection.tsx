import { useEffect, useMemo, useState } from 'react'
import { BarChart3 } from 'lucide-react'

import type {
  AdminProgressReport,
  AdminReport,
  RoutinePerformanceReport,
} from '../../../domain/entities/AdminReports'
import { createAdminReportRepository } from '../../../infrastructure/repositories/admin/adminReportRepositoryFactory'
import { createProgramRepository } from '../../../infrastructure/repositories/programs/programRepositoryFactory'
import { createRoutineRepository } from '../../../infrastructure/repositories/routines/routineRepositoryFactory'
import { formatDate } from '../../utils/formatDate'
import CustomSelect from '../common/CustomSelect'
import ExportPdfButton from '../common/ExportPdfButton'
import SectionCard from '../common/SectionCard'
import SectionTabs from '../common/SectionTabs'
import ReportBarChart from '../reports/ReportBarChart'
import ReportTable, { type ReportColumn } from '../reports/ReportTable'
import GeneratedRoutinesReport from '../reports/GeneratedRoutinesReport'
import PopularExercisesReport from '../reports/PopularExercisesReport'
import ProgramAnalysisReport from '../reports/ProgramAnalysisReport'
import RoutineComparisonReport from '../reports/RoutineComparisonReport'
import ValidatedRoutinesReport from '../reports/ValidatedRoutinesReport'

const reportRepository = createAdminReportRepository()
const programRepository = createProgramRepository()
const routineRepository = createRoutineRepository()

const TABS = [
  { id: 'progress', label: 'Progreso general' },
  { id: 'generated', label: 'Rutinas generadas' },
  { id: 'popular', label: 'Ejercicios populares' },
  { id: 'validations', label: 'Validaciones' },
  { id: 'performance', label: 'Desempeño en rutinas' },
  { id: 'comparison', label: 'Comparación de rutinas' },
  { id: 'programAnalysis', label: 'Análisis de programas' },
] as const

type ReportsTab = (typeof TABS)[number]['id']

type FilterOption = { id: number; name: string }

const PROGRAM_TABS: ReportsTab[] = ['progress']
const DATE_TABS: ReportsTab[] = ['progress', 'performance']

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

function percent(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(1)} %`
}

/** Panel global de reportes del administrador (RF-22 a RF-31). */
function AdminReportsSection() {
  const [activeTab, setActiveTab] = useState<ReportsTab>('progress')
  const [clientId, setClientId] = useState<number | undefined>()
  const [programId, setProgramId] = useState<number | undefined>()
  const [routineIds, setRoutineIds] = useState<number[]>([])
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [clients, setClients] = useState<FilterOption[]>([])
  const [programs, setPrograms] = useState<FilterOption[]>([])
  const [validators, setValidators] = useState<FilterOption[]>([])
  const [routines, setRoutines] = useState<FilterOption[]>([])
  const [optionsReady, setOptionsReady] = useState(false)
  const [optionsError, setOptionsError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<{ key: string; data: AdminReport } | null>(
    null,
  )
  const [loadError, setLoadError] = useState<{ key: string; message: string } | null>(
    null,
  )

  useEffect(() => {
    let isActive = true

    Promise.all([
      programRepository.getAll(),
      routineRepository.getAll(),
      reportRepository.getValidators(),
      reportRepository.getClients().catch(() => []),
    ])
      .then(([loadedPrograms, loadedRoutines, loadedValidators, loadedClients]) => {
        if (!isActive) return
        setPrograms(
          loadedPrograms.map(({ id, name }) => ({ id, name })),
        )
        setRoutines(loadedRoutines.map(({ id, name }) => ({ id, name })))
        setValidators(
          loadedValidators.map(({ id, name }) => ({
            id,
            name: name ?? `Revisor #${id}`,
          })),
        )
        setClients(
          loadedClients.map(({ id, name }) => ({
            id,
            name: name ?? `Cliente #${id}`,
          })),
        )
      })
      .catch((loadError: unknown) => {
        if (!isActive) return
        setOptionsError(describeError(loadError, 'No se pudieron cargar los filtros.'))
      })
      .finally(() => {
        if (isActive) setOptionsReady(true)
      })

    return () => {
      isActive = false
    }
  }, [])

  const activeProgramId =
    activeTab === 'progress' ? programId : (programId ?? programs[0]?.id)
  const performanceRoutineId = routineIds[0] ?? routines[0]?.id
  const requestKey = [
    activeTab,
    clientId ?? '',
    activeProgramId ?? '',
    performanceRoutineId ?? '',
    dateFrom,
    dateTo,
  ].join('|')
  const filters = useMemo(
    () => ({
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    }),
    [dateFrom, dateTo],
  )

  useEffect(() => {
    if (
      !optionsReady ||
      activeTab === 'generated' ||
      activeTab === 'popular' ||
      activeTab === 'validations' ||
      activeTab === 'comparison' ||
      activeTab === 'programAnalysis'
    ) {
      return
    }
    let isActive = true

    let query: Promise<AdminReport>
    switch (activeTab) {
      case 'progress':
        query = reportRepository.getProgressReport({
          ...filters,
          clientId,
          programId: activeProgramId,
          routineId: routineIds[0],
        })
        break
      case 'performance':
        query = reportRepository.getRoutinePerformance({
          ...filters,
          routineId: performanceRoutineId,
        })
        break
    }

    query
      .then((data) => {
        if (isActive) setLoaded({ key: requestKey, data })
      })
      .catch((queryError: unknown) => {
        if (!isActive) return
        setLoadError({
          key: requestKey,
          message: describeError(queryError, 'No se pudo cargar el reporte.'),
        })
      })

    return () => {
      isActive = false
    }
  }, [
    activeProgramId,
    activeTab,
    clientId,
    dateFrom,
    dateTo,
    filters,
    optionsReady,
    performanceRoutineId,
    requestKey,
    routineIds,
  ])

  // Los datos de la consulta anterior no se muestran mientras cambian los filtros.
  const report = loaded?.key === requestKey ? loaded.data : null
  const error = loadError?.key === requestKey ? loadError.message : null
  const isLoading = !optionsReady || (!report && !error)

  const performanceColumns: ReportColumn<RoutinePerformanceReport['routines'][number]>[] = [
    { key: 'name', label: 'Rutina', value: (row) => row.routineName },
    { key: 'sessions', label: 'Sesiones', value: (row) => row.sessions },
    { key: 'clients', label: 'Clientes', value: (row) => row.clientCount },
    {
      key: 'rate',
      label: 'Finalización',
      value: (row) => row.averageCompletionRate ?? 0,
      render: (row) => percent(row.averageCompletionRate),
    },
  ]

  const progressClientColumns: ReportColumn<AdminProgressReport['byClient'][number]>[] = [
    { key: 'client', label: 'Cliente', value: (row) => row.clientName },
    { key: 'sessions', label: 'Sesiones', value: (row) => row.sessions },
    { key: 'minutes', label: 'Minutos', value: (row) => row.totalMinutes },
    {
      key: 'avgDuration',
      label: 'Duración media',
      value: (row) => row.averageDurationMinutes,
      render: (row) => `${Math.round(row.averageDurationMinutes)} min`,
    },
    {
      key: 'rate',
      label: 'Cumplimiento',
      value: (row) => row.averageCompletionRate,
      render: (row) => `${Math.round(row.averageCompletionRate)} %`,
    },
    {
      key: 'exercises',
      label: 'Ejercicios',
      value: (row) =>
        row.completedExercises /
        (row.totalRoutineExercises || row.executedExercises || 1),
      render: (row) =>
        `${row.completedExercises}/${row.totalRoutineExercises || row.executedExercises}`,
    },
  ]

  const progressRoutineColumns: ReportColumn<AdminProgressReport['byRoutine'][number]>[] = [
    { key: 'routine', label: 'Rutina', value: (row) => row.routineName },
    { key: 'sessions', label: 'Sesiones', value: (row) => row.sessions },
    { key: 'minutes', label: 'Minutos', value: (row) => row.totalMinutes },
    {
      key: 'rate',
      label: 'Cumplimiento',
      value: (row) => row.averageCompletionRate,
      render: (row) => `${Math.round(row.averageCompletionRate)} %`,
    },
  ]

  const progressSessionColumns: ReportColumn<AdminProgressReport['recentSessions'][number]>[] = [
    {
      key: 'date',
      label: 'Fecha',
      value: (row) => new Date(row.date).getTime(),
      render: (row) => formatDate(row.date),
    },
    { key: 'client', label: 'Cliente', value: (row) => row.clientName },
    { key: 'routine', label: 'Rutina', value: (row) => row.routineName },
    {
      key: 'duration',
      label: 'Duración',
      value: (row) => row.durationMinutes,
      render: (row) => `${row.durationMinutes} min`,
    },
    {
      key: 'rate',
      label: 'Finalización',
      value: (row) => row.completionRate,
      render: (row) => `${Math.round(row.completionRate)} %`,
    },
  ]

  const tabLabel = TABS.find((tab) => tab.id === activeTab)?.label ?? 'Reportes'
  const fallbackFileName = `MatCom-Reportes-${tabLabel}`

  const handleDownloadPdf = async (): Promise<void> => {
    if (!reportRepository.downloadReportPdf) {
      window.print()
      return
    }
    if (
      activeTab === 'generated' ||
      activeTab === 'popular' ||
      activeTab === 'validations' ||
      activeTab === 'comparison' ||
      activeTab === 'programAnalysis'
    ) {
      return
    }

    switch (activeTab) {
      case 'progress':
        await reportRepository.downloadReportPdf(
          {
            tab: 'progress',
            filters: {
              ...filters,
              clientId,
              programId: activeProgramId,
              routineId: routineIds[0],
            },
          },
          fallbackFileName,
        )
        break
      case 'performance':
        await reportRepository.downloadReportPdf(
          {
            tab: 'performance',
            filters: { ...filters, routineId: performanceRoutineId },
          },
          fallbackFileName,
        )
        break
    }
  }

  function renderReport() {
    switch (activeTab) {
      case 'progress': {
        const data = report as AdminProgressReport | null
        if (!data) return null
        return (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                <p className="text-xs font-semibold text-[#78908d]">
                  Sesiones ejecutadas
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#164b47]">
                  {data.summary.sessions}
                </p>
                <p className="mt-1 text-xs text-[#91a29f]">
                  {data.client ? `De ${data.client.name}` : 'En todo el gimnasio'}
                </p>
              </article>
              <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                <p className="text-xs font-semibold text-[#78908d]">
                  Cumplimiento promedio
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#008d82]">
                  {Math.round(data.summary.averageCompletionRate)} %
                </p>
                <p className="mt-1 text-xs text-[#91a29f]">
                  Ejercicios completados
                </p>
              </article>
              <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                <p className="text-xs font-semibold text-[#78908d]">
                  Tiempo acumulado
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#164b47]">
                  {data.summary.totalMinutes} min
                </p>
                <p className="mt-1 text-xs text-[#91a29f]">
                  Media: {Math.round(data.summary.averageDurationMinutes)} min/sesión
                </p>
              </article>
              <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                <p className="text-xs font-semibold text-[#78908d]">
                  Ejercicios completados
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#008d82]">
                  {data.summary.completedExercises}/
                  {data.summary.totalRoutineExercises || data.summary.executedExercises}
                </p>
                <p className="mt-1 text-xs text-[#91a29f]">
                  En el periodo consultado
                </p>
              </article>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <ReportBarChart
                title="Sesiones por programa"
                bars={data.byProgram.map((item) => ({
                  label: item.programName,
                  value: item.sessions,
                  detail: `${Math.round(item.averageCompletionRate)} % cumplimiento`,
                }))}
              />
              <ReportBarChart
                title="Evolución mensual de sesiones"
                bars={data.byMonth.map((item) => ({
                  label: item.month,
                  value: item.sessions,
                  detail: `${item.totalMinutes} min`,
                }))}
              />
            </div>

            <SectionCard>
              <h3 className="mb-4 font-bold text-[#214c48]">
                Progreso por cliente
              </h3>
              <ReportTable
                columns={progressClientColumns}
                rows={data.byClient}
                rowKey={(row) => row.clientId}
              />
            </SectionCard>

            <SectionCard>
              <h3 className="mb-4 font-bold text-[#214c48]">
                Progreso por rutina
              </h3>
              <ReportTable
                columns={progressRoutineColumns}
                rows={data.byRoutine}
                rowKey={(row) => row.routineId}
              />
            </SectionCard>

            <SectionCard>
              <h3 className="mb-4 font-bold text-[#214c48]">
                Actividad reciente
              </h3>
              <ReportTable
                columns={progressSessionColumns}
                rows={data.recentSessions}
                rowKey={(row) => row.id}
              />
            </SectionCard>
          </>
        )
      }
      case 'performance': {
        const data = report as RoutinePerformanceReport | null
        if (!data) return null
        return (
          <>
            <ReportBarChart
              title="Finalización por intensidad"
              unit=" %"
              bars={data.summary.byIntensity.map((item) => ({
                label: item.intensity,
                value: item.completionRate ?? 0,
                detail:
                  item.completionRate === null
                    ? 'Sin ejecuciones'
                    : `${item.completedExecutions}/${item.plannedExecutions}`,
              }))}
            />
            <SectionCard>
              <h3 className="mb-4 font-bold text-[#214c48]">
                Desempeño en rutinas
              </h3>
              <ReportTable
                columns={performanceColumns}
                rows={data.routines}
                rowKey={(row) => row.routineId}
              />
            </SectionCard>
          </>
        )
      }
    }
  }

  return (
    <div className="space-y-6">
      <SectionTabs
        tabs={TABS}
        activeId={activeTab}
        ariaLabel="Tipos de reporte"
        idPrefix="admin-reports"
        onChange={setActiveTab}
      />

      <div
        role="tabpanel"
        id={`admin-reports-panel-${activeTab}`}
        aria-labelledby={`admin-reports-tab-${activeTab}`}
        className="space-y-5"
      >
        {optionsError && (
          <p role="alert" className="text-sm text-rose-700">
            {optionsError}
          </p>
        )}

        {activeTab === 'generated' ||
        activeTab === 'popular' ||
        activeTab === 'validations' ||
        activeTab === 'comparison' ||
        activeTab === 'programAnalysis' ? (
          !optionsReady ? (
            <SectionCard>
              <p className="py-10 text-center text-sm text-[#829693]">
                Cargando {tabLabel.toLowerCase()}…
              </p>
            </SectionCard>
          ) : activeTab === 'generated' ? (
            <GeneratedRoutinesReport programs={programs} />
          ) : activeTab === 'popular' ? (
            <PopularExercisesReport programs={programs} />
          ) : activeTab === 'comparison' ? (
            <RoutineComparisonReport programs={programs} />
          ) : activeTab === 'programAnalysis' ? (
            <ProgramAnalysisReport programs={programs} />
          ) : (
            <ValidatedRoutinesReport mode="select" validators={validators} />
          )
        ) : (
          <>
            <SectionCard>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 place-items-center rounded-xl bg-[#eaf5f3] text-[#00645d]">
                    <BarChart3 size={18} />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-[#214c48]">
                      Reportes globales
                    </h2>
                    <p className="mt-1 text-xs text-[#52716d]">
                      Consulta, ordena y exporta los resultados del gimnasio.
                    </p>
                  </div>
                </div>
                <ExportPdfButton
                  documentTitle={fallbackFileName}
                  onExport={handleDownloadPdf}
                />
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {activeTab === 'progress' && (
            <CustomSelect
              value={clientId ? String(clientId) : ''}
              placeholder="Todos los clientes"
              ariaLabel="Filtrar reporte por cliente"
              options={[
                { value: '', label: 'Todos los clientes' },
                ...clients.map((client) => ({
                  value: String(client.id),
                  label: client.name,
                })),
              ]}
              onChange={(value) => setClientId(value ? Number(value) : undefined)}
            />
          )}

          {PROGRAM_TABS.includes(activeTab) && (
            <CustomSelect
              value={activeProgramId ? String(activeProgramId) : ''}
              placeholder={
                activeTab === 'progress'
                  ? 'Todos los programas'
                  : 'Selecciona un programa'
              }
              ariaLabel="Filtrar reporte por programa"
              options={[
                ...(activeTab === 'progress'
                  ? [{ value: '', label: 'Todos los programas' }]
                  : []),
                ...programs.map((program) => ({
                  value: String(program.id),
                  label: program.name,
                })),
              ]}
              onChange={(value) => setProgramId(value ? Number(value) : undefined)}
            />
          )}

          {DATE_TABS.includes(activeTab) && (
            <>
              <label className="flex items-center gap-2 rounded-xl border border-[#cedddb] bg-[#fbfdfd] px-3 py-2 text-xs font-semibold text-[#52716d]">
                <span className="shrink-0">Desde</span>
                <input
                  type="date"
                  aria-label="Fecha inicial del reporte"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(event) => setDateFrom(event.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-xs font-normal text-[#173f3d] outline-none"
                />
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-[#cedddb] bg-[#fbfdfd] px-3 py-2 text-xs font-semibold text-[#52716d]">
                <span className="shrink-0">Hasta</span>
                <input
                  type="date"
                  aria-label="Fecha final del reporte"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(event) => setDateTo(event.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-xs font-normal text-[#173f3d] outline-none"
                />
              </label>
            </>
          )}
        </div>

        {(activeTab === 'performance' || activeTab === 'progress') && (
          <fieldset className="mt-4">
            <legend className="text-xs font-bold text-[#315652]">
              Rutina a analizar (opcional)
            </legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {activeTab === 'progress' && (
                <label className="flex items-center gap-2 rounded-lg border border-[#dce8e7] bg-white px-3 py-2 text-xs text-[#315652]">
                  <input
                    type="radio"
                    name="admin-report-routine"
                    checked={routineIds.length === 0}
                    onChange={() => setRoutineIds([])}
                  />
                  Todas las rutinas
                </label>
              )}
              {routines.slice(0, 10).map((routine) => (
                <label
                  key={routine.id}
                  className="flex items-center gap-2 rounded-lg border border-[#dce8e7] bg-white px-3 py-2 text-xs text-[#315652]"
                >
                  <input
                    type="radio"
                    name="admin-report-routine"
                    checked={
                      (routineIds[0] ?? (activeTab === 'progress' ? undefined : routines[0]?.id)) === routine.id
                    }
                    onChange={() => setRoutineIds([routine.id])}
                  />
                  {routine.name}
                </label>
              ))}
            </div>
            </fieldset>
          )}
            </SectionCard>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {isLoading ? (
              <SectionCard>
                <p className="py-10 text-center text-sm text-[#829693]">
                  Cargando {tabLabel.toLowerCase()}…
                </p>
              </SectionCard>
            ) : (
              report && renderReport()
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default AdminReportsSection