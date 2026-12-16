import { useEffect, useMemo, useState } from 'react'
import { BarChart3 } from 'lucide-react'

import type {
  AdjustmentPerformanceReport,
  AdminProgressReport,
  AdminReport,
  ExerciseAbandonmentReport,
  GeneratedRoutinesReport,
  IntensityPerformanceReport,
  RoutineComparisonReport,
  RoutinePerformanceReport,
  TopExercisesReport,
  ValidationsReport,
} from '../../../domain/entities/AdminReports'
import { createAdminReportRepository } from '../../../infrastructure/repositories/admin/adminReportRepositoryFactory'
import { createProgramRepository } from '../../../infrastructure/repositories/programs/programRepositoryFactory'
import { createRoutineRepository } from '../../../infrastructure/repositories/routines/routineRepositoryFactory'
import { formatDate } from '../../utils/formatDate'
import CustomSelect from '../common/CustomSelect'
import ExportPdfButton from '../common/ExportPdfButton'
import SectionCard from '../common/SectionCard'
import SectionTabs from '../common/SectionTabs'
import ReportBarChart from './ReportBarChart'
import ReportTable, { type ReportColumn } from './ReportTable'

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
  { id: 'intensity', label: 'Intensidad y desempeño' },
  { id: 'abandonment', label: 'Abandono' },
  { id: 'adjustments', label: 'Ajustes' },
] as const

type ReportsTab = (typeof TABS)[number]['id']

type FilterOption = { id: number; name: string }

const PROGRAM_TABS: ReportsTab[] = [
  'progress',
  'generated',
  'popular',
  'intensity',
  'abandonment',
  'adjustments',
]
const DATE_TABS: ReportsTab[] = [
  'progress',
  'generated',
  'validations',
  'performance',
  'intensity',
]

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
  const [validatorId, setValidatorId] = useState<number | undefined>()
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
  const activeValidatorId = validatorId ?? validators[0]?.id
  const selectedRoutineIds = useMemo(
    () =>
      routineIds.length
        ? routineIds.slice(0, 5)
        : routines.slice(0, 2).map((routine) => routine.id),
    [routineIds, routines],
  )
  const routineKey = selectedRoutineIds.join(',')
  const requirementError = !optionsReady
    ? null
    : activeTab === 'generated' || activeTab === 'popular'
      ? !activeProgramId
        ? 'No hay programas registrados para consultar este reporte.'
        : null
      : activeTab === 'validations' && !activeValidatorId
        ? 'No hay revisores registrados para consultar este reporte.'
        : activeTab === 'comparison' && selectedRoutineIds.length < 2
          ? 'Selecciona al menos dos rutinas para comparar.'
          : null
  const requestKey = [
    activeTab,
    clientId ?? '',
    activeProgramId ?? '',
    activeValidatorId ?? '',
    routineKey,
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
    if (!optionsReady || requirementError) return
    let isActive = true
    const comparisonIds = selectedRoutineIds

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
      case 'generated':
        query = reportRepository.getGeneratedRoutines(
          activeProgramId as number,
          filters,
        )
        break
      case 'popular':
        query = reportRepository.getTopExercises(activeProgramId as number)
        break
      case 'validations':
        query = reportRepository.getValidations(
          activeValidatorId as number,
          filters,
        )
        break
      case 'performance':
        query = reportRepository.getRoutinePerformance({
          ...filters,
          routineId: comparisonIds[0],
        })
        break
      case 'comparison':
        query = reportRepository.getRoutineComparison(comparisonIds)
        break
      case 'intensity':
        query = reportRepository.getIntensityPerformance({
          ...filters,
          programId: activeProgramId,
        })
        break
      case 'abandonment':
        query = reportRepository.getExerciseAbandonment({
          programId: activeProgramId,
        })
        break
      case 'adjustments':
        query = reportRepository.getAdjustmentPerformance({
          programId: activeProgramId,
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
    activeValidatorId,
    clientId,
    dateFrom,
    dateTo,
    filters,
    optionsReady,
    requestKey,
    requirementError,
    routineIds,
    routineKey,
    selectedRoutineIds,
  ])

  // Los datos de la consulta anterior no se muestran mientras cambian los filtros.
  const report = loaded?.key === requestKey ? loaded.data : null
  const error = requirementError ?? (loadError?.key === requestKey ? loadError.message : null)
  const isLoading = !optionsReady || (!report && !error)

  function toggleRoutine(id: number) {
    setRoutineIds((current) => {
      const selected = current.length
        ? current
        : routines.slice(0, 2).map((routine) => routine.id)

      if (selected.includes(id)) {
        // La comparación necesita al menos dos rutinas.
        return selected.length > 2 ? selected.filter((item) => item !== id) : selected
      }
      if (selected.length >= 5) return selected
      return [...selected, id]
    })
  }

  const generatedColumns: ReportColumn<GeneratedRoutinesReport['routines'][number]>[] = [
    { key: 'name', label: 'Rutina', value: (row) => row.routineName },
    { key: 'creator', label: 'Creador', value: (row) => row.creatorName },
    { key: 'date', label: 'Fecha', value: (row) => formatDate(row.date) },
    {
      key: 'exercises',
      label: 'Ejercicios',
      value: (row) => row.parameters.exercisesNumber,
    },
    {
      key: 'strength',
      label: 'Fuerza',
      value: (row) => row.parameters.strength,
    },
    { key: 'cardio', label: 'Cardio', value: (row) => row.parameters.cardio },
    {
      key: 'flexibility',
      label: 'Flexibilidad',
      value: (row) => row.parameters.flexibility,
    },
  ]

  const topExerciseColumns: ReportColumn<TopExercisesReport['exercises'][number]>[] = [
    { key: 'rank', label: '#', value: (row) => row.rank },
    { key: 'name', label: 'Ejercicio', value: (row) => row.name },
    { key: 'intensity', label: 'Intensidad', value: (row) => row.intensity },
    {
      key: 'muscles',
      label: 'Grupos musculares',
      value: (row) => row.muscleGroups.map((group) => group.name).join(', ') || '—',
    },
    { key: 'uses', label: 'Rutinas', value: (row) => row.routinesCount },
    {
      key: 'usage',
      label: 'Uso',
      value: (row) => percent(row.usagePercentage),
    },
  ]

  const validationColumns: ReportColumn<ValidationsReport['validations'][number]>[] = [
    { key: 'name', label: 'Rutina', value: (row) => row.routineName },
    {
      key: 'programs',
      label: 'Programas',
      value: (row) => row.programs.map((program) => program.name).join(', '),
    },
    { key: 'state', label: 'Resultado', value: (row) => row.state },
    {
      key: 'date',
      label: 'Fecha',
      value: (row) => formatDate(row.validationDate),
    },
    { key: 'observations', label: 'Observaciones', value: (row) => row.observations },
  ]

  const performanceColumns: ReportColumn<RoutinePerformanceReport['routines'][number]>[] = [
    { key: 'name', label: 'Rutina', value: (row) => row.routineName },
    { key: 'sessions', label: 'Sesiones', value: (row) => row.sessions },
    { key: 'clients', label: 'Clientes', value: (row) => row.clientCount },
    {
      key: 'rate',
      label: 'Finalización',
      value: (row) => percent(row.averageCompletionRate),
    },
  ]

  const intensityColumns: ReportColumn<IntensityPerformanceReport['programs'][number]>[] = [
    { key: 'name', label: 'Programa', value: (row) => row.programName },
    { key: 'sessions', label: 'Sesiones', value: (row) => row.sessions },
    { key: 'coefficient', label: 'Coeficiente', value: (row) => row.correlation.coefficient ?? '—' },
    {
      key: 'strength',
      label: 'Fuerza',
      value: (row) => row.correlation.strength ?? '—',
    },
    {
      key: 'direction',
      label: 'Dirección',
      value: (row) => row.correlation.direction ?? '—',
    },
  ]

  const abandonmentColumns: ReportColumn<ExerciseAbandonmentReport['exercises'][number]>[] = [
    { key: 'rank', label: '#', value: (row) => row.rank },
    { key: 'name', label: 'Ejercicio', value: (row) => row.name },
    { key: 'creator', label: 'Creador', value: (row) => row.creator.name },
    {
      key: 'programs',
      label: 'Programas',
      value: (row) => row.programs.map((program) => program.name).join(', '),
    },
    { key: 'assigned', label: 'Asignados', value: (row) => row.assignedClients },
    { key: 'abandoned', label: 'Abandonados', value: (row) => row.abandonedClients },
    {
      key: 'rate',
      label: 'Tasa',
      value: (row) => percent(row.abandonmentRate),
    },
  ]

  const adjustmentColumns: ReportColumn<AdjustmentPerformanceReport['rows'][number]>[] = [
    { key: 'name', label: 'Cliente', value: (row) => row.clientName },
    { key: 'location', label: 'Sede', value: (row) => row.locationName },
    { key: 'program', label: 'Programa', value: (row) => row.programName },
    {
      key: 'client',
      label: 'Cliente %',
      value: (row) => percent(row.clientAverage),
    },
    {
      key: 'locationAverage',
      label: 'Sede %',
      value: (row) => percent(row.locationAverage),
    },
    {
      key: 'difference',
      label: 'Diferencia',
      value: (row) =>
        row.difference === null
          ? '—'
          : `${row.difference > 0 ? '+' : ''}${row.difference} pp`,
    },
    { key: 'status', label: 'Estado', value: (row) => row.status },
  ]

  const progressClientColumns: ReportColumn<AdminProgressReport['byClient'][number]>[] = [
    { key: 'client', label: 'Cliente', value: (row) => row.clientName },
    { key: 'sessions', label: 'Sesiones', value: (row) => row.sessions },
    { key: 'minutes', label: 'Minutos', value: (row) => row.totalMinutes },
    {
      key: 'avgDuration',
      label: 'Duración media',
      value: (row) => `${Math.round(row.averageDurationMinutes)} min`,
    },
    {
      key: 'rate',
      label: 'Cumplimiento',
      value: (row) => `${Math.round(row.averageCompletionRate)} %`,
    },
    {
      key: 'exercises',
      label: 'Ejercicios',
      value: (row) => `${row.completedExercises}/${row.totalRoutineExercises || row.executedExercises}`,
    },
  ]

  const progressRoutineColumns: ReportColumn<AdminProgressReport['byRoutine'][number]>[] = [
    { key: 'routine', label: 'Rutina', value: (row) => row.routineName },
    { key: 'sessions', label: 'Sesiones', value: (row) => row.sessions },
    { key: 'minutes', label: 'Minutos', value: (row) => row.totalMinutes },
    {
      key: 'rate',
      label: 'Cumplimiento',
      value: (row) => `${Math.round(row.averageCompletionRate)} %`,
    },
  ]

  const progressSessionColumns: ReportColumn<AdminProgressReport['recentSessions'][number]>[] = [
    { key: 'date', label: 'Fecha', value: (row) => formatDate(row.date) },
    { key: 'client', label: 'Cliente', value: (row) => row.clientName },
    { key: 'routine', label: 'Rutina', value: (row) => row.routineName },
    { key: 'duration', label: 'Duración', value: (row) => `${row.durationMinutes} min` },
    {
      key: 'rate',
      label: 'Finalización',
      value: (row) => `${Math.round(row.completionRate)} %`,
    },
  ]

  const tabLabel = TABS.find((tab) => tab.id === activeTab)?.label ?? 'Reportes'
  const fallbackFileName = `MatCom-Reportes-${tabLabel}`

  const handleDownloadPdf = async (): Promise<void> => {
    if (!reportRepository.downloadReportPdf) {
      window.print()
      return
    }
    if (requirementError) throw new Error(requirementError)

    const comparisonIds = selectedRoutineIds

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
      case 'generated':
        await reportRepository.downloadReportPdf(
          {
            tab: 'generated',
            programId: activeProgramId as number,
            filters,
          },
          fallbackFileName,
        )
        break
      case 'popular':
        await reportRepository.downloadReportPdf(
          {
            tab: 'popular',
            programId: activeProgramId as number,
          },
          fallbackFileName,
        )
        break
      case 'validations':
        await reportRepository.downloadReportPdf(
          {
            tab: 'validations',
            validatorId: activeValidatorId as number,
            filters,
          },
          fallbackFileName,
        )
        break
      case 'performance':
        await reportRepository.downloadReportPdf(
          {
            tab: 'performance',
            filters: { ...filters, routineId: comparisonIds[0] },
          },
          fallbackFileName,
        )
        break
      case 'comparison':
        await reportRepository.downloadReportPdf(
          {
            tab: 'comparison',
            ids: comparisonIds,
          },
          fallbackFileName,
        )
        break
      case 'intensity':
        await reportRepository.downloadReportPdf(
          {
            tab: 'intensity',
            filters: { ...filters, programId: activeProgramId },
          },
          fallbackFileName,
        )
        break
      case 'abandonment':
        await reportRepository.downloadReportPdf(
          {
            tab: 'abandonment',
            filters: { programId: activeProgramId },
          },
          fallbackFileName,
        )
        break
      case 'adjustments':
        await reportRepository.downloadReportPdf(
          {
            tab: 'adjustments',
            filters: { programId: activeProgramId },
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
      case 'generated': {
        const data = report as GeneratedRoutinesReport | null
        if (!data) return null
        return (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                <p className="text-xs font-semibold text-[#78908d]">Programa</p>
                <p className="mt-2 text-lg font-extrabold text-[#164b47]">
                  {data.program.name}
                </p>
              </article>
              <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                <p className="text-xs font-semibold text-[#78908d]">Rutinas</p>
                <p className="mt-2 text-2xl font-extrabold text-[#008d82]">
                  {data.total}
                </p>
              </article>
              <ReportBarChart
                title="Parámetros promedio"
                bars={[
                  {
                    label: 'Fuerza',
                    value: average(data.routines.map((row) => row.parameters.strength)),
                  },
                  {
                    label: 'Cardio',
                    value: average(data.routines.map((row) => row.parameters.cardio)),
                  },
                  {
                    label: 'Flexibilidad',
                    value: average(
                      data.routines.map((row) => row.parameters.flexibility),
                    ),
                  },
                ]}
              />
            </div>
            <SectionCard>
              <h3 className="mb-4 font-bold text-[#214c48]">
                Rutinas generadas automáticamente
              </h3>
              <ReportTable
                columns={generatedColumns}
                rows={data.routines}
                rowKey={(row) => row.routineId}
              />
            </SectionCard>
          </>
        )
      }
      case 'popular': {
        const data = report as TopExercisesReport | null
        if (!data) return null
        return (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              <ReportBarChart
                title="Usos por intensidad"
                bars={(data.summary.usageByIntensity ?? []).map((item) => ({
                  label: item.intensity,
                  value: item.uses,
                  detail: percent(item.percentage),
                }))}
              />
              <ReportBarChart
                title="Usos por grupo muscular"
                bars={(data.summary.usageByMuscleGroup ?? []).map((item) => ({
                  label: item.name,
                  value: item.uses,
                  detail: percent(item.percentage),
                }))}
              />
            </div>
            <SectionCard>
              <h3 className="mb-1 font-bold text-[#214c48]">
                Ejercicios más utilizados
              </h3>
              <p className="mb-4 text-xs text-[#91a29f]">
                {data.totalFinalRoutines} rutinas finales en {data.program.name}
              </p>
              <ReportTable
                columns={topExerciseColumns}
                rows={data.exercises}
                rowKey={(row) => row.exerciseId}
              />
            </SectionCard>
          </>
        )
      }
      case 'validations': {
        const data = report as ValidationsReport | null
        if (!data) return null
        return (
          <>
            <ReportBarChart
              title="Validaciones del revisor"
              bars={[
                { label: 'Aprobadas', value: data.summary.approved },
                { label: 'Rechazadas', value: data.summary.rejected },
              ]}
            />
            <SectionCard>
              <h3 className="mb-4 font-bold text-[#214c48]">
                Validaciones de {data.validator.name ?? 'Revisor eliminado'}
              </h3>
              <ReportTable
                columns={validationColumns}
                rows={data.validations}
                rowKey={(row) => row.validationId}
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
      case 'comparison': {
        const data = report as RoutineComparisonReport | null
        if (!data) return null
        return (
          <div className="grid gap-5 lg:grid-cols-2">
            {data.routines.map((routine) => (
              <SectionCard key={routine.id}>
                <h3 className="font-bold text-[#214c48]">{routine.name}</h3>
                <p className="mt-1 text-xs text-[#91a29f]">
                  {routine.programs.map((program) => program.name).join(', ')} ·{' '}
                  {routine.exerciseCount} ejercicios ·{' '}
                  {routine.balance.criteriaMet}/{routine.balance.criteriaEvaluated}{' '}
                  criterios cumplidos
                </p>
                <div className="mt-4">
                  <ReportBarChart
                    title="Distribución muscular"
                    bars={routine.muscleGroupDistribution.map((item) => ({
                      label: item.name,
                      value: item.exercises,
                      detail: percent(item.percentage),
                    }))}
                  />
                </div>
                <div className="mt-4">
                  <ReportBarChart
                    title="Distribución por intensidad"
                    bars={routine.intensityDistribution.map((item) => ({
                      label: item.intensity,
                      value: item.exercises,
                      detail: percent(item.percentage),
                    }))}
                  />
                </div>
                <ul className="mt-4 space-y-2">
                  {routine.criteria.map((criterion) => (
                    <li
                      key={criterion.code}
                      className="flex items-start justify-between gap-3 text-xs"
                    >
                      <span className="text-[#52716d]">{criterion.name}</span>
                      <span
                        className={`shrink-0 font-bold ${
                          criterion.status === 'MET'
                            ? 'text-emerald-700'
                            : criterion.status === 'NOT_MET'
                              ? 'text-rose-700'
                              : 'text-[#91a29f]'
                        }`}
                      >
                        {criterion.status === 'MET'
                          ? 'Cumplido'
                          : criterion.status === 'NOT_MET'
                            ? 'No cumplido'
                            : 'No evaluable'}
                      </span>
                    </li>
                  ))}
                </ul>
              </SectionCard>
            ))}
          </div>
        )
      }
      case 'intensity': {
        const data = report as IntensityPerformanceReport | null
        if (!data) return null
        return (
          <>
            <SectionCard>
              <h3 className="mb-4 font-bold text-[#214c48]">
                Correlación por programa
              </h3>
              <ReportTable
                columns={intensityColumns}
                rows={data.programs}
                rowKey={(row) => row.programId}
              />
            </SectionCard>
            {data.programs.map((program) => (
              <ReportBarChart
                key={program.programId}
                title={`Rendimiento por intensidad · ${program.programName}`}
                unit=" %"
                bars={program.byIntensity.map((item) => ({
                  label: item.intensity,
                  value: item.averagePerformance ?? 0,
                  detail:
                    item.averagePerformance === null
                      ? 'Sin ejecuciones'
                      : `${item.completedExercises}/${item.plannedExercises}`,
                }))}
              />
            ))}
          </>
        )
      }
      case 'abandonment': {
        const data = report as ExerciseAbandonmentReport | null
        if (!data) return null
        return (
          <>
            <ReportBarChart
              title="Tasa global de abandono"
              unit=" %"
              bars={[
                {
                  label: 'Abandono',
                  value: data.summary.abandonmentRate,
                  detail: `${data.summary.exercisesAnalyzed} ejercicios analizados`,
                },
              ]}
            />
            <SectionCard>
              <h3 className="mb-1 font-bold text-[#214c48]">
                Ejercicios con mayor abandono
              </h3>
              <p className="mb-4 text-xs text-[#91a29f]">
                Sin ejecuciones desde el{' '}
                {formatDate(data.period.cutoffDate)}
              </p>
              <ReportTable
                columns={abandonmentColumns}
                rows={data.exercises}
                rowKey={(row) => row.exerciseId}
              />
            </SectionCard>
          </>
        )
      }
      case 'adjustments': {
        const data = report as AdjustmentPerformanceReport | null
        if (!data) return null
        return (
          <>
            <ReportBarChart
              title="Clientes con ajuste frente a su sede"
              bars={[
                { label: 'Por encima', value: data.summary.above },
                { label: 'Igual', value: data.summary.equal },
                { label: 'Por debajo', value: data.summary.below },
                { label: 'Sin datos', value: data.summary.noData },
              ]}
            />
            <SectionCard>
              <h3 className="mb-4 font-bold text-[#214c48]">
                Desempeño tras ajustes de rutina
              </h3>
              <ReportTable
                columns={adjustmentColumns}
                rows={data.rows}
                rowKey={(row) => `${row.clientId}-${row.programId}`}
              />
            </SectionCard>
          </>
        )
      }
    }
  }

  return (
    <div className="space-y-5">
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

        {optionsError && (
          <p role="alert" className="mt-4 text-sm text-rose-700">
            {optionsError}
          </p>
        )}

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

          {activeTab === 'validations' && (
            <CustomSelect
              value={activeValidatorId ? String(activeValidatorId) : ''}
              placeholder="Selecciona un revisor"
              ariaLabel="Filtrar reporte por revisor"
              options={validators.map((validator) => ({
                value: String(validator.id),
                label: validator.name,
              }))}
              onChange={(value) => setValidatorId(value ? Number(value) : undefined)}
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

        {(activeTab === 'comparison' ||
          activeTab === 'performance' ||
          activeTab === 'progress') && (
          <fieldset className="mt-4">
            <legend className="text-xs font-bold text-[#315652]">
              {activeTab === 'comparison'
                ? 'Rutinas a comparar (entre 2 y 5)'
                : 'Rutina a analizar (opcional)'}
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
                    type={activeTab === 'comparison' ? 'checkbox' : 'radio'}
                    name={activeTab === 'comparison' ? 'admin-report-routines' : 'admin-report-routine'}
                    checked={
                      activeTab === 'comparison'
                        ? selectedRoutineIds.includes(routine.id)
                        : (routineIds[0] ?? (activeTab === 'progress' ? undefined : routines[0]?.id)) === routine.id
                    }
                    onChange={() => {
                      if (activeTab === 'comparison') {
                        toggleRoutine(routine.id)
                      } else {
                        setRoutineIds([routine.id])
                      }
                    }}
                  />
                  {routine.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </SectionCard>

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
        className="space-y-5 pt-1"
      >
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
      </div>
    </div>
  )
}

function average(values: number[]): number {
  if (values.length === 0) return 0
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 100) / 100
}

export default AdminReportsSection