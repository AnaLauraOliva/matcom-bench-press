import { useEffect, useMemo, useState } from 'react'
import { FileDown } from 'lucide-react'

import { DownloadRoutineComparisonPdf } from '../../../application/use-cases/reports/DownloadRoutineComparisonPdf'
import { GetProgramRoutines } from '../../../application/use-cases/reports/GetProgramRoutines'
import { GetRoutineComparison } from '../../../application/use-cases/reports/GetRoutineComparison'
import type {
  ComparedRoutine,
  ComparisonCriterionCode,
  ComparisonCriterionStatus,
  ComparisonExerciseType,
  ComparisonProgramRoutine,
  RoutineComparison,
} from '../../../domain/entities/RoutineComparison'
import { createRoutineComparisonRepository } from '../../../infrastructure/repositories/reports/routineComparisonRepositoryFactory'
import { downloadBlob } from '../../utils/downloadFile'
import { formatGenerationParameters } from '../../utils/formatGenerationParameters'
import CustomSelect from '../common/CustomSelect'
import ScrollArea from '../common/ScrollArea'
import SectionCard from '../common/SectionCard'
import ComparisonBarChart, {
  type ComparisonChartSeries,
} from './RoutineComparisonCharts'
import type { ReportProgramOption } from './GeneratedRoutinesReport'

const comparisonRepository = createRoutineComparisonRepository()
const getProgramRoutines = new GetProgramRoutines(comparisonRepository)
const getRoutineComparison = new GetRoutineComparison(comparisonRepository)
const downloadRoutineComparisonPdf = new DownloadRoutineComparisonPdf(
  comparisonRepository,
)

const ROUTINES_LOAD_ERROR = 'No se pudieron cargar las rutinas del programa.'
const COMPARISON_LOAD_ERROR = 'No se pudo cargar la comparación de rutinas.'
const EXPORT_ERROR = 'No se pudo exportar la comparación a PDF.'
const SERIES_COLORS = ['#00a699', '#004c4c'] as const

const EXERCISE_TYPE_LABELS: Record<ComparisonExerciseType, string> = {
  FUERZA: 'Fuerza',
  CARDIO: 'Cardio',
  FLEXIBILIDAD: 'Flexibilidad',
}

const CRITERION_STATUS: Record<
  ComparisonCriterionStatus,
  { label: string; className: string }
> = {
  MET: { label: 'Cumplido', className: 'text-emerald-700' },
  NOT_MET: { label: 'No cumplido', className: 'text-rose-700' },
  NOT_EVALUABLE: { label: 'No evaluable', className: 'text-[#91a29f]' },
}

const PARAMETER_LABELS: Record<
  keyof ReturnType<typeof formatGenerationParameters>,
  string
> = {
  strength: 'Fuerza',
  cardio: 'Cardio',
  flexibility: 'Flexibilidad',
}

type RoutineComparisonReportProps = {
  /** Programas que el panel actual permite consultar. */
  programs: readonly ReportProgramOption[]
  /** Aclaración opcional bajo el título Programa; se omite si no se indica. */
  programScopeMessage?: string
}

function formatCriterionStatus(status: ComparisonCriterionStatus): string {
  return CRITERION_STATUS[status].label
}

function routineCriterionMessage(
  routine: ComparedRoutine,
  code: ComparisonCriterionCode,
): string | undefined {
  return routine.criteria.find((criterion) => criterion.code === code)?.message
}

/**
 * Reporte reutilizable de comparación entre dos rutinas del mismo programa.
 *
 * El componente no conoce roles: quien lo monta decide qué programas ofrece.
 * Muestra las distribuciones por grupo muscular e intensidad, el resumen y los
 * criterios de equilibrio del backend, y exporta el PDF comparativo.
 */
function RoutineComparisonReport({
  programs,
  programScopeMessage,
}: RoutineComparisonReportProps) {
  const [selectedProgramId, setSelectedProgramId] = useState<number | undefined>()
  const [routinesState, setRoutinesState] = useState<{
    programId: number
    routines: ComparisonProgramRoutine[]
    error: string | null
  } | null>(null)
  const [selection, setSelection] = useState<{
    programId: number
    firstId?: number
    secondId?: number
  } | null>(null)
  const [comparisonState, setComparisonState] = useState<{
    key: string
    data: RoutineComparison | null
    error: string | null
  } | null>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const activeProgramId =
    selectedProgramId !== undefined &&
    programs.some((program) => program.id === selectedProgramId)
      ? selectedProgramId
      : programs[0]?.id

  useEffect(() => {
    if (activeProgramId === undefined) return

    let isMounted = true

    getProgramRoutines
      .execute(activeProgramId)
      .then((routines) => {
        if (isMounted) {
          setRoutinesState({ programId: activeProgramId, routines, error: null })
        }
      })
      .catch(() => {
        if (isMounted) {
          setRoutinesState({
            programId: activeProgramId,
            routines: [],
            error: ROUTINES_LOAD_ERROR,
          })
        }
      })

    return () => {
      isMounted = false
    }
  }, [activeProgramId])

  const routinesLoaded =
    routinesState?.programId === activeProgramId ? routinesState : null
  const isLoadingRoutines =
    activeProgramId !== undefined && routinesLoaded === null
  const routines = routinesLoaded?.routines ?? []

  const explicitFirstId =
    selection !== null && selection.programId === activeProgramId
      ? selection.firstId
      : undefined
  const explicitSecondId =
    selection !== null && selection.programId === activeProgramId
      ? selection.secondId
      : undefined
  const firstRoutineId = routines.some((routine) => routine.id === explicitFirstId)
    ? explicitFirstId
    : routines[0]?.id
  const secondRoutineId =
    explicitSecondId !== undefined &&
    explicitSecondId !== firstRoutineId &&
    routines.some((routine) => routine.id === explicitSecondId)
      ? explicitSecondId
      : routines.find((routine) => routine.id !== firstRoutineId)?.id
  const canCompare =
    firstRoutineId !== undefined && secondRoutineId !== undefined

  const comparisonIds = useMemo(
    () =>
      firstRoutineId !== undefined && secondRoutineId !== undefined
        ? [firstRoutineId, secondRoutineId]
        : [],
    [firstRoutineId, secondRoutineId],
  )
  const comparisonKey = comparisonIds.join('|')

  useEffect(() => {
    if (comparisonIds.length !== 2) return

    let isMounted = true
    const [firstId, secondId] = comparisonIds

    getRoutineComparison
      .execute([firstId, secondId])
      .then((data) => {
        if (isMounted) {
          setComparisonState({ key: comparisonKey, data, error: null })
        }
      })
      .catch(() => {
        if (isMounted) {
          setComparisonState({
            key: comparisonKey,
            data: null,
            error: COMPARISON_LOAD_ERROR,
          })
        }
      })

    return () => {
      isMounted = false
    }
  }, [comparisonIds, comparisonKey])

  if (programs.length === 0) {
    return (
      <SectionCard>
        <p className="py-8 text-center text-sm text-[#91a29f]">
          No hay programas disponibles para consultar este reporte.
        </p>
      </SectionCard>
    )
  }

  const isComparing =
    canCompare && comparisonState?.key !== comparisonKey
  const comparison = !canCompare || isComparing ? null : (comparisonState?.data ?? null)
  const comparisonError =
    !canCompare || isComparing ? null : (comparisonState?.error ?? null)

  const handleProgramChange = (value: string) => {
    const programId = Number(value)
    setSelectedProgramId(programId)
    setSelection({ programId })
    setExportError(null)
  }

  const handleFirstRoutineChange = (value: string) => {
    if (activeProgramId === undefined) return
    setSelection({
      programId: activeProgramId,
      firstId: Number(value),
      secondId: secondRoutineId,
    })
    setExportError(null)
  }

  const handleSecondRoutineChange = (value: string) => {
    if (activeProgramId === undefined) return
    setSelection({
      programId: activeProgramId,
      firstId: firstRoutineId,
      secondId: Number(value),
    })
    setExportError(null)
  }

  const handleExport = async () => {
    if (!canCompare) return

    setExporting(true)
    setExportError(null)

    try {
      const pdf = await downloadRoutineComparisonPdf.execute([
        firstRoutineId,
        secondRoutineId,
      ])
      downloadBlob(pdf.content, pdf.fileName)
    } catch (error) {
      setExportError(
        error instanceof Error && error.message ? error.message : EXPORT_ERROR,
      )
    } finally {
      setExporting(false)
    }
  }

  const firstRoutineOptions = routines.filter(
    (routine) => routine.id !== secondRoutineId,
  )
  const secondRoutineOptions = routines.filter(
    (routine) => routine.id !== firstRoutineId,
  )

  const series: ComparisonChartSeries[] = comparison
    ? comparison.routines.map((routine, index) => ({
        id: routine.id,
        name: routine.name,
        color: SERIES_COLORS[index % SERIES_COLORS.length],
      }))
    : []

  const buildRows = (
    entries: readonly {
      label: string
      percentages: readonly { routineId: number; percentage: number }[]
    }[],
    keyOf: (label: string) => string,
  ) =>
    entries.map((entry) => ({
      key: keyOf(entry.label),
      label: entry.label,
      percentages: Object.fromEntries(
        entry.percentages.map((item) => [item.routineId, item.percentage]),
      ),
    }))

  return (
    <div className="space-y-6">
      <SectionCard>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="w-full max-w-xs text-xs font-semibold text-[#52716d]">
            <span className="mb-2 block">Programa</span>
            {programScopeMessage && (
              <p className="mb-2 text-xs font-normal text-[#91a29f]">
                {programScopeMessage}
              </p>
            )}
            <CustomSelect
              value={activeProgramId !== undefined ? String(activeProgramId) : ''}
              options={programs.map((program) => ({
                value: String(program.id),
                label: program.name,
              }))}
              placeholder="Elige un programa"
              ariaLabel="Programa de la comparación de rutinas"
              onChange={handleProgramChange}
            />
          </div>

          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting || !canCompare}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cde0dd] bg-[#eaf5f3] px-4 py-2.5 text-xs font-bold text-[#00645d] transition hover:bg-[#d7ece8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FileDown size={15} aria-hidden="true" />
            <span>{exporting ? 'Exportando…' : 'Exportar a PDF'}</span>
          </button>
        </div>

        {routinesLoaded && !routinesLoaded.error && routines.length >= 2 && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 text-xs font-semibold text-[#52716d]">
              <span className="mb-2 block">Primera rutina</span>
              <CustomSelect
                value={firstRoutineId !== undefined ? String(firstRoutineId) : ''}
                options={firstRoutineOptions.map((routine) => ({
                  value: String(routine.id),
                  label: routine.name,
                }))}
                placeholder="Elige una rutina"
                ariaLabel="Primera rutina a comparar"
                onChange={handleFirstRoutineChange}
              />
            </div>
            <div className="min-w-0 text-xs font-semibold text-[#52716d]">
              <span className="mb-2 block">Segunda rutina</span>
              <CustomSelect
                value={secondRoutineId !== undefined ? String(secondRoutineId) : ''}
                options={secondRoutineOptions.map((routine) => ({
                  value: String(routine.id),
                  label: routine.name,
                }))}
                placeholder="Elige una rutina"
                ariaLabel="Segunda rutina a comparar"
                onChange={handleSecondRoutineChange}
              />
            </div>
          </div>
        )}
      </SectionCard>

      {exportError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {exportError}
        </div>
      )}

      {isLoadingRoutines && (
        <SectionCard>
          <p className="py-4 text-sm text-[#718783]">
            Cargando rutinas del programa…
          </p>
        </SectionCard>
      )}

      {routinesLoaded?.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {routinesLoaded.error}
        </div>
      )}

      {routinesLoaded && !routinesLoaded.error && routines.length < 2 && (
        <SectionCard>
          <p className="py-8 text-center text-sm text-[#91a29f]">
            El programa necesita al menos dos rutinas para comparar.
          </p>
        </SectionCard>
      )}

      {canCompare && isComparing && !comparisonError && (
        <SectionCard>
          <p className="py-4 text-sm text-[#718783]">
            Cargando comparación de rutinas…
          </p>
        </SectionCard>
      )}

      {comparisonError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {comparisonError}
        </div>
      )}

      {comparison && (
        <>
          <section
            aria-label="Resumen de las rutinas comparadas"
            className="grid gap-4 lg:grid-cols-2"
          >
            {comparison.routines.map((routine) => {
              const percentages = formatGenerationParameters(
                routine.declaredParameters,
              )
              const parameterSummary = (
                Object.keys(PARAMETER_LABELS) as Array<
                  keyof typeof PARAMETER_LABELS
                >
              )
                .map(
                  (key) =>
                    `${PARAMETER_LABELS[key]} ${percentages[key]}`,
                )
                .join(' · ')
              const typeSummary = routine.typeProportions
                .map(
                  (item) =>
                    `${EXERCISE_TYPE_LABELS[item.type]} ${item.exercisesOfType}`,
                )
                .join(' · ')

              return (
                <article
                  key={routine.id}
                  aria-label={`Rutina ${routine.name}`}
                  className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-[#214c48]">{routine.name}</h3>
                      <p className="mt-1 text-xs text-[#91a29f]">
                        {routine.programs.map((program) => program.name).join(', ')}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#eaf5f3] px-2.5 py-1 text-[11px] font-semibold text-[#00645d]">
                      {routine.validationStatus ?? 'Sin validar'}
                    </span>
                  </div>

                  <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-semibold text-[#78908d]">
                        Ejercicios
                      </dt>
                      <dd className="mt-1 text-sm font-bold text-[#164b47]">
                        {routine.exerciseCount}/
                        {routine.declaredParameters.exercisesNumber} ejercicios
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-[#78908d]">
                        Balance
                      </dt>
                      <dd className="mt-1 text-sm font-bold text-[#164b47]">
                        {routine.balance.criteriaMet}/
                        {routine.balance.criteriaEvaluated} criterios cumplidos
                        {' · '}
                        {routine.balance.balanced
                          ? 'Balanceada'
                          : 'No balanceada'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-[#78908d]">
                        Parámetros declarados
                      </dt>
                      <dd className="mt-1 text-xs text-[#52716d]">
                        {parameterSummary}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-[#78908d]">
                        Ejercicios por tipo
                      </dt>
                      <dd className="mt-1 text-xs text-[#52716d]">
                        {typeSummary}
                      </dd>
                    </div>
                  </dl>
                </article>
              )
            })}
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <ComparisonBarChart
              title="Distribución por grupo muscular"
              description="Porcentaje de ejercicios por grupo muscular en cada rutina"
              series={series}
              rows={buildRows(
                comparison.comparison.muscleGroups.map((group) => ({
                  label: group.name,
                  percentages: group.percentages,
                })),
                (name) => name,
              )}
            />
            <ComparisonBarChart
              title="Distribución por intensidad"
              description="Porcentaje de ejercicios por nivel de intensidad en cada rutina"
              series={series}
              rows={buildRows(
                comparison.comparison.intensities.map((item) => ({
                  label: item.intensity,
                  percentages: item.percentages,
                })),
                (label) => label,
              )}
            />
          </div>

          <SectionCard>
            <h3 className="font-bold text-[#214c48]">Criterios de equilibrio</h3>
            <p className="mt-1 text-xs text-[#91a29f]">
              Estado y observación de cada criterio para las rutinas comparadas
            </p>
            <ScrollArea className="mt-4 overflow-x-auto">
              <table className="w-full min-w-160 text-left text-sm">
                <caption className="sr-only">
                  Criterios de equilibrio por rutina
                </caption>
                <thead>
                  <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                    <th scope="col" className="px-3 py-2.5 font-bold">
                      Criterio
                    </th>
                    {comparison.routines.map((routine) => (
                      <th
                        key={routine.id}
                        scope="col"
                        className="px-3 py-2.5 font-bold"
                      >
                        {routine.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {comparison.comparison.criteria.map((criterion) => (
                    <tr
                      key={criterion.code}
                      className="border-b border-[#f0f4f3] last:border-0"
                    >
                      <th
                        scope="row"
                        className="px-3 py-3 font-semibold text-[#315652]"
                      >
                        {criterion.name}
                      </th>
                      {comparison.routines.map((routine) => {
                        const result = criterion.results.find(
                          (item) => item.routineId === routine.id,
                        )
                        const status = result?.status ?? 'NOT_EVALUABLE'

                        return (
                          <td key={routine.id} className="px-3 py-3 align-top">
                            <span
                              className={`text-xs font-bold ${CRITERION_STATUS[status].className}`}
                            >
                              {formatCriterionStatus(status)}
                            </span>
                            <p className="mt-1 text-xs text-[#718783]">
                              {routineCriterionMessage(routine, criterion.code) ??
                                'Sin observación.'}
                            </p>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>
          </SectionCard>
        </>
      )}
    </div>
  )
}

export default RoutineComparisonReport
