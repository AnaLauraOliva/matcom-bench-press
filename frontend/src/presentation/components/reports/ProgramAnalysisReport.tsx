import { useEffect, useState } from 'react'
import { ListChecks } from 'lucide-react'

import type {
  AdjustmentPerformanceReport,
  AdjustmentPerformanceStatus,
  CorrelationDirection,
  CorrelationStrength,
  ExerciseAbandonmentReport,
  IntensityPerformanceReport,
} from '../../../domain/entities/AdminReports'
import { createAdminReportRepository } from '../../../infrastructure/repositories/admin/adminReportRepositoryFactory'
import { formatDate } from '../../utils/formatDate'
import CustomSelect from '../common/CustomSelect'
import DescriptionDialog from '../common/DescriptionDialog'
import ExportPdfButton from '../common/ExportPdfButton'
import SectionCard from '../common/SectionCard'
import ComparisonBarChart, {
  type ComparisonChartSeries,
} from './RoutineComparisonCharts'
import ReportBarChart from './ReportBarChart'
import ReportTable, { type ReportColumn } from './ReportTable'
import type { ReportProgramOption } from './GeneratedRoutinesReport'

const reportRepository = createAdminReportRepository()

const LOAD_ERROR = 'No se pudo cargar el análisis del programa.'
const SERIES_COLORS = ['#00a699', '#004c4c'] as const
const ADJUSTED_CLIENTS_SERIES = 1
const LOCATION_AVERAGE_SERIES = 2

const INTENSITY_LABELS: Record<string, string> = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
}

const STRENGTH_LABELS: Record<CorrelationStrength, string> = {
  NULA: 'Nula',
  DEBIL: 'Débil',
  MODERADA: 'Moderada',
  FUERTE: 'Fuerte',
}

const DIRECTION_LABELS: Record<CorrelationDirection, string> = {
  POSITIVA: 'Positiva',
  NEGATIVA: 'Negativa',
  NINGUNA: 'Sin dirección',
}

const ADJUSTMENT_STATUS_LABELS: Record<AdjustmentPerformanceStatus, string> = {
  POR_ENCIMA: 'Por encima',
  IGUAL: 'Igual',
  POR_DEBAJO: 'Por debajo',
  SIN_DATOS: 'Sin datos',
}

const ADJUSTMENT_SERIES: readonly ComparisonChartSeries[] = [
  { id: ADJUSTED_CLIENTS_SERIES, name: 'Clientes con ajuste', color: SERIES_COLORS[0] },
  { id: LOCATION_AVERAGE_SERIES, name: 'Promedio de la sede', color: SERIES_COLORS[1] },
]

const ASPECT_OPTIONS = [
  { value: 'intensity', label: 'Correlación intensidad-rendimiento' },
  { value: 'abandonment', label: 'Abandono de ejercicios' },
  { value: 'adjustments', label: 'Clientes con ajuste frente a su sede' },
] as const

type AnalysisAspect = (typeof ASPECT_OPTIONS)[number]['value']

type ProgramAnalysisReportProps = {
  /** Programas que el panel actual permite consultar. */
  programs: readonly ReportProgramOption[]
  /** Aclaración opcional bajo el selector de programa; se omite si no se indica. */
  programScopeMessage?: string
}

function percent(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(1)} %`
}

function intensityLabel(value: string): string {
  return INTENSITY_LABELS[value] ?? value
}

function differenceLabel(value: number | null): string {
  if (value === null) return '—'
  return `${value > 0 ? '+' : ''}${value.toFixed(1)} pp`
}

/**
 * Reporte reutilizable de análisis de un programa de entrenamiento.
 *
 * Reúne la correlación entre intensidad y rendimiento, el top de ejercicios con
 * mayor abandono (con acceso a sus programas) y la comparación de los clientes
 * que pidieron ajustes frente al promedio de su sede. El componente no conoce
 * roles: quien lo monta decide qué programas ofrece.
 */
function ProgramAnalysisReport({
  programs,
  programScopeMessage,
}: ProgramAnalysisReportProps) {
  const [selectedProgramId, setSelectedProgramId] = useState<number | undefined>()
  const [aspect, setAspect] = useState<AnalysisAspect>('intensity')
  const [loaded, setLoaded] = useState<{
    key: string
    intensity: IntensityPerformanceReport
    abandonment: ExerciseAbandonmentReport
    adjustments: AdjustmentPerformanceReport
  } | null>(null)
  const [loadError, setLoadError] = useState<{
    key: string
    message: string
  } | null>(null)
  const [programsDialog, setProgramsDialog] = useState<{
    exerciseName: string
    programs: readonly { id: number; name: string }[]
  } | null>(null)

  const activeProgramId =
    selectedProgramId !== undefined &&
    programs.some((program) => program.id === selectedProgramId)
      ? selectedProgramId
      : programs[0]?.id
  const activeKey = activeProgramId !== undefined ? String(activeProgramId) : ''

  useEffect(() => {
    if (activeProgramId === undefined) return

    let isMounted = true
    const key = String(activeProgramId)

    Promise.all([
      reportRepository.getIntensityPerformance({ programId: activeProgramId }),
      reportRepository.getExerciseAbandonment({ programId: activeProgramId }),
      reportRepository.getAdjustmentPerformance({ programId: activeProgramId }),
    ])
      .then(([intensity, abandonment, adjustments]) => {
        if (isMounted) {
          setLoaded({ key, intensity, abandonment, adjustments })
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoadError({ key, message: LOAD_ERROR })
        }
      })

    return () => {
      isMounted = false
    }
  }, [activeProgramId])

  const data = loaded?.key === activeKey ? loaded : null
  const error = loadError?.key === activeKey ? loadError.message : null
  const isLoading = activeProgramId !== undefined && !data && !error
  const intensityProgram = data?.intensity.programs.find(
    (program) => program.programId === activeProgramId,
  )

  const downloadPdf = reportRepository.downloadReportPdf?.bind(reportRepository)
  const exportSection = (
    tab: 'intensity' | 'abandonment' | 'adjustments',
    documentTitle: string,
  ) =>
    downloadPdf && activeProgramId !== undefined
      ? () =>
          downloadPdf(
            { tab, filters: { programId: activeProgramId } },
            documentTitle,
          )
      : undefined

  const abandonmentColumns: ReportColumn<
    ExerciseAbandonmentReport['exercises'][number]
  >[] = [
    { key: 'rank', label: '#', value: (row) => row.rank },
    { key: 'name', label: 'Ejercicio', value: (row) => row.name },
    { key: 'creator', label: 'Entrenador', value: (row) => row.creator.name },
    {
      key: 'programs',
      label: 'Programas',
      value: (row) => row.programs.map((program) => program.name).join(', '),
      render: (row) =>
        row.programs.length === 0 ? (
          <span className="text-[#91a29f]">—</span>
        ) : (
          <button
            type="button"
            aria-label={`Ver programas de ${row.name}`}
            onClick={() =>
              setProgramsDialog({
                exerciseName: row.name,
                programs: row.programs,
              })
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
          >
            <ListChecks size={15} aria-hidden="true" />
            Ver programas
          </button>
        ),
    },
    { key: 'assigned', label: 'Asignados', value: (row) => row.assignedClients },
    {
      key: 'abandoned',
      label: 'Abandonados',
      value: (row) => row.abandonedClients,
    },
    {
      key: 'rate',
      label: 'Tasa',
      value: (row) => row.abandonmentRate,
      render: (row) => percent(row.abandonmentRate),
    },
  ]

  const adjustmentColumns: ReportColumn<
    AdjustmentPerformanceReport['rows'][number]
  >[] = [
    { key: 'client', label: 'Cliente', value: (row) => row.clientName },
    { key: 'location', label: 'Sede', value: (row) => row.locationName },
    {
      key: 'requests',
      label: 'Solicitudes',
      value: (row) => row.adjustmentRequests,
    },
    {
      key: 'clientAverage',
      label: 'Cliente',
      value: (row) => percent(row.clientAverage),
    },
    {
      key: 'locationAverage',
      label: 'Sede',
      value: (row) => percent(row.locationAverage),
    },
    {
      key: 'difference',
      label: 'Diferencia',
      value: (row) => differenceLabel(row.difference),
    },
    {
      key: 'status',
      label: 'Estado',
      value: (row) => ADJUSTMENT_STATUS_LABELS[row.status],
    },
  ]

  if (programs.length === 0) {
    return (
      <SectionCard>
        <p className="py-8 text-center text-sm text-[#91a29f]">
          No hay programas disponibles para consultar este reporte.
        </p>
      </SectionCard>
    )
  }

  return (
    <div className="space-y-6">
      <SectionCard>
        <div className="grid max-w-2xl gap-4 text-xs font-semibold text-[#52716d] sm:grid-cols-2">
          <div>
            <span className="mb-2 block">Programa</span>
            <CustomSelect
              value={
                activeProgramId !== undefined ? String(activeProgramId) : ''
              }
              options={programs.map((program) => ({
                value: String(program.id),
                label: program.name,
              }))}
              placeholder="Elige un programa"
              ariaLabel="Programa del análisis de programas"
              onChange={(value) =>
                setSelectedProgramId(value ? Number(value) : undefined)
              }
            />
            {programScopeMessage && (
              <p className="mt-2 text-xs font-normal text-[#91a29f]">
                {programScopeMessage}
              </p>
            )}
          </div>
          <div>
            <span className="mb-2 block">Aspecto a analizar</span>
            <CustomSelect
              value={aspect}
              options={ASPECT_OPTIONS.map((option) => ({
                value: option.value,
                label: option.label,
              }))}
              placeholder="Elige un aspecto"
              ariaLabel="Aspecto a analizar"
              onChange={(value) => {
                const option = ASPECT_OPTIONS.find(
                  (item) => item.value === value,
                )
                if (option) setAspect(option.value)
              }}
            />
          </div>
        </div>
      </SectionCard>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {isLoading && (
        <SectionCard>
          <p className="py-4 text-sm text-[#718783]">
            Cargando análisis del programa…
          </p>
        </SectionCard>
      )}

      {data && aspect === 'intensity' && (
        <>
          <SectionCard>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-[#214c48]">
                  Intensidad y desempeño
                </h3>
                <p className="mt-1 text-xs text-[#91a29f]">
                  Correlación entre el nivel de intensidad de los ejercicios y
                  el rendimiento promedio de los clientes
                </p>
              </div>
              <ExportPdfButton
                label="Exportar intensidad"
                onExport={exportSection(
                  'intensity',
                  'MatCom-Analisis-Intensidad',
                )}
              />
            </div>

            {intensityProgram ? (
              <>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-xs font-semibold text-[#78908d]">
                      Coeficiente (r)
                    </dt>
                    <dd className="mt-1 text-sm font-bold text-[#164b47]">
                      {intensityProgram.correlation.coefficient === null
                        ? '—'
                        : intensityProgram.correlation.coefficient.toFixed(2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-[#78908d]">
                      Fuerza
                    </dt>
                    <dd className="mt-1 text-sm font-bold text-[#164b47]">
                      {intensityProgram.correlation.strength
                        ? STRENGTH_LABELS[intensityProgram.correlation.strength]
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-[#78908d]">
                      Dirección
                    </dt>
                    <dd className="mt-1 text-sm font-bold text-[#164b47]">
                      {intensityProgram.correlation.direction
                        ? DIRECTION_LABELS[
                            intensityProgram.correlation.direction
                          ]
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-[#78908d]">
                      Muestras
                    </dt>
                    <dd className="mt-1 text-sm font-bold text-[#164b47]">
                      {intensityProgram.correlation.dataPoints}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 text-xs text-[#52716d]">
                  {intensityProgram.correlation.explanation}
                </p>
                <p className="mt-1 text-xs text-[#91a29f]">
                  {intensityProgram.sessions} sesiones ·{' '}
                  {intensityProgram.clients} clientes
                </p>
              </>
            ) : (
              <p className="py-6 text-center text-sm text-[#91a29f]">
                No hay sesiones registradas para este programa.
              </p>
            )}
          </SectionCard>

          {intensityProgram && (
            <ReportBarChart
              title="Rendimiento promedio por intensidad"
              unit=" %"
              bars={intensityProgram.byIntensity.map((item) => ({
                label: intensityLabel(item.intensity),
                value: item.averagePerformance ?? 0,
                detail:
                  item.averagePerformance === null
                    ? 'Sin ejecuciones'
                    : `${item.completedExercises}/${item.plannedExercises} ejercicios`,
              }))}
            />
          )}
        </>
      )}

      {data && aspect === 'abandonment' && (
        <SectionCard>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-[#214c48]">
                  Abandono de ejercicios
                </h3>
                <p className="mt-1 text-xs text-[#91a29f]">
                  Ejercicios con mayor tasa de abandono en el último mes (corte{' '}
                  {formatDate(data.abandonment.period.cutoffDate)})
                </p>
              </div>
              <ExportPdfButton
                label="Exportar abandono"
                onExport={exportSection(
                  'abandonment',
                  'MatCom-Analisis-Abandono',
                )}
              />
            </div>

            <p className="mt-3 text-xs text-[#52716d]">
              {data.abandonment.summary.exercisesAnalyzed} ejercicios analizados
              {' · '}
              {data.abandonment.summary.abandonedAssignments}/
              {data.abandonment.summary.assignments} asignaciones abandonadas
              {' · '}
              Tasa global {percent(data.abandonment.summary.abandonmentRate)}
            </p>

            <div className="mt-4">
              <ReportTable
                caption="Ejercicios con mayor tasa de abandono"
                columns={abandonmentColumns}
                rows={data.abandonment.exercises}
                rowKey={(row) => row.exerciseId}
              />
            </div>
          </SectionCard>
      )}

      {data && aspect === 'adjustments' && (
        <SectionCard>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-[#214c48]">
                  Clientes con ajuste frente a su sede
                </h3>
                <p className="mt-1 text-xs text-[#91a29f]">
                  Finalización de los clientes que solicitaron un ajuste frente
                  al promedio general de su sede
                </p>
              </div>
              <ExportPdfButton
                label="Exportar ajustes"
                onExport={exportSection(
                  'adjustments',
                  'MatCom-Analisis-Ajustes',
                )}
              />
            </div>

            <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <dt className="text-xs font-semibold text-[#78908d]">
                  Clientes
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#164b47]">
                  {data.adjustments.summary.total}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#78908d]">
                  Por encima
                </dt>
                <dd className="mt-1 text-sm font-bold text-emerald-700">
                  {data.adjustments.summary.above}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#78908d]">Igual</dt>
                <dd className="mt-1 text-sm font-bold text-[#164b47]">
                  {data.adjustments.summary.equal}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#78908d]">
                  Por debajo
                </dt>
                <dd className="mt-1 text-sm font-bold text-rose-700">
                  {data.adjustments.summary.below}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#78908d]">
                  Sin datos
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#91a29f]">
                  {data.adjustments.summary.noData}
                </dd>
              </div>
            </dl>

            <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(17rem,0.7fr)_minmax(0,1.6fr)] xl:items-start">
              <ComparisonBarChart
                title="Comparación por sede"
                description="Promedio de finalización de los clientes con ajuste frente al promedio de la sede"
                series={ADJUSTMENT_SERIES}
                rows={data.adjustments.byLocationProgram.map((item) => ({
                  key: `${item.locationId}-${item.programId}`,
                  label: item.locationName,
                  percentages: {
                    [ADJUSTED_CLIENTS_SERIES]: item.adjustedAverage ?? 0,
                    [LOCATION_AVERAGE_SERIES]: item.locationAverage ?? 0,
                  },
                }))}
              />
              <ReportTable
                caption="Desempeño de clientes con ajuste frente a su sede"
                columns={adjustmentColumns}
                rows={data.adjustments.rows}
                rowKey={(row) => `${row.clientId}-${row.programId}`}
              />
            </div>
          </SectionCard>
      )}

      {programsDialog && (
        <DescriptionDialog
          title="Programas del ejercicio"
          subtitle={programsDialog.exerciseName}
          closeLabel="Cerrar programas del ejercicio"
          onClose={() => setProgramsDialog(null)}
        >
          <ul className="space-y-2 text-sm text-[#52716d]">
            {programsDialog.programs.map((program) => (
              <li
                key={program.id}
                className="rounded-lg bg-white px-3 py-2 font-semibold"
              >
                {program.name}
              </li>
            ))}
          </ul>
        </DescriptionDialog>
      )}
    </div>
  )
}

export default ProgramAnalysisReport
