import { useMemo, useState, type FormEvent } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  CheckCircle2,
  Clock,
  PlusCircle,
} from 'lucide-react'

import type { ClientProgram } from '../../../domain/entities/ClientProfile'
import type {
  ClientProgressReport,
  ClientRoutine,
  LogWorkoutSessionInput,
  WorkoutSession,
} from '../../../domain/entities/ClientTraining'
import type { ProgressFilters } from '../../hooks/useClientDashboard'
import { formatDate } from '../../utils/formatDate'
import CustomSelect from '../common/CustomSelect'
import ExportPdfButton from '../common/ExportPdfButton'
import NumberField from '../common/NumberField'
import ScrollArea from '../common/ScrollArea'
import {
  IntensityCompletionChart,
  SessionEvolutionChart,
  sortProgressRows,
  type ProgressSortColumn,
  type SortDirection,
} from './ClientProgressCharts'
import { extractRoutineExercises } from './routineBlockStrategies'

type ClientSessionsProps = {
  clientName: string
  routines: ClientRoutine[]
  sessions: WorkoutSession[]
  enrolledPrograms: ClientProgram[]
  progressReport: ClientProgressReport | null
  selectedProgramId?: number
  selectedRoutineId?: number
  isLoggingSession: boolean
  onLogSession: (input: LogWorkoutSessionInput) => Promise<WorkoutSession>
  onFilterProgress: (filters: ProgressFilters) => Promise<void>
}

type SessionsTab = 'log' | 'reports'

/**
 * Gestiona el registro de sesiones ejecutadas ante una rutina asignada
 * y la pestaña de reportes de progreso con filtros por programa/rutina,
 * gráficos SVG, ordenamiento por columna y exportación a PDF.
 */
function ClientSessions({
  clientName,
  routines,
  sessions,
  enrolledPrograms,
  progressReport,
  selectedProgramId,
  selectedRoutineId,
  isLoggingSession,
  onLogSession,
  onFilterProgress,
}: ClientSessionsProps) {
  const [activeTab, setActiveTab] = useState<SessionsTab>('log')

  const defaultRoutineId =
    routines.find((routine) => routine.isActive)?.id ?? routines[0]?.id ?? 0
  const [routineId, setRoutineId] = useState<string>(
    defaultRoutineId ? String(defaultRoutineId) : '',
  )
  const [durationMinutes, setDurationMinutes] = useState('45')
  const [overallNotes, setOverallNotes] = useState('')
  const [completedMap, setCompletedMap] = useState<Record<number, boolean>>({})
  const [logError, setLogError] = useState<string | null>(null)
  const [logSuccess, setLogSuccess] = useState<string | null>(null)

  const [sortColumn, setSortColumn] = useState<ProgressSortColumn>('executedAt')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')

  const selectedRoutine = useMemo(
    () =>
      routines.find((item) => String(item.id) === routineId) ??
      routines.find((item) => item.isActive) ??
      routines[0] ??
      null,
    [routineId, routines],
  )

  const routineExercises = useMemo(
    () => (selectedRoutine ? extractRoutineExercises(selectedRoutine) : []),
    [selectedRoutine],
  )

  const isExerciseCompleted = (exerciseId: number) =>
    completedMap[exerciseId] ?? true

  const toggleExerciseCompletion = (exerciseId: number) => {
    setCompletedMap((current) => ({
      ...current,
      [exerciseId]: !(current[exerciseId] ?? true),
    }))
  }

  const completedPreviewCount = routineExercises.filter((exercise) =>
    isExerciseCompleted(exercise.exerciseId),
  ).length

  const previewRate =
    routineExercises.length > 0
      ? Math.round((completedPreviewCount / routineExercises.length) * 100)
      : 0

  const handleLogSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedRoutine || routineExercises.length === 0) return

    setLogError(null)
    setLogSuccess(null)

    try {
      await onLogSession({
        routineId: selectedRoutine.id,
        durationMinutes: Number(durationMinutes),
        overallNotes,
        exerciseResults: routineExercises.map((exercise) => ({
          exerciseId: exercise.exerciseId,
          exerciseName: exercise.exerciseName,
          intensity: exercise.intensity,
          completed: isExerciseCompleted(exercise.exerciseId),
        })),
      })

      setOverallNotes('')
      setCompletedMap({})
      setLogSuccess(
        'Sesión registrada correctamente. Tu reporte de progreso fue actualizado.',
      )
    } catch (error) {
      setLogError(
        error instanceof Error
          ? error.message
          : 'No se pudo registrar la sesión.',
      )
    }
  }

  const handleSort = (column: ProgressSortColumn) => {
    if (sortColumn === column) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortColumn(column)
      setSortDirection(column === 'executedAt' ? 'desc' : 'asc')
    }
  }

  const sortedHistory = useMemo(() => {
    if (!progressReport) return []
    return sortProgressRows(progressReport.history, sortColumn, sortDirection)
  }, [progressReport, sortColumn, sortDirection])

  const selectedProgramName =
    enrolledPrograms.find((program) => program.programId === selectedProgramId)
      ?.programName ?? 'Todos los programas'

  const selectedFilterRoutineName =
    routines.find((item) => item.id === selectedRoutineId)?.name ??
    'Todas las rutinas'

  const renderSortIcon = (column: ProgressSortColumn) => {
    if (sortColumn !== column) {
      return <ArrowUpDown size={13} className="text-[#9bb2ae]" />
    }
    return sortDirection === 'asc' ? (
      <ArrowUp size={13} className="text-[#00645d]" />
    ) : (
      <ArrowDown size={13} className="text-[#00645d]" />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3ecea] bg-white p-3 print:hidden">
        <div className="flex flex-wrap gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'log'}
            onClick={() => setActiveTab('log')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              activeTab === 'log'
                ? 'bg-[#004c4c] text-white'
                : 'text-[#607976] hover:bg-[#f1f7f6]'
            }`}
          >
            <Activity size={16} /> Registrar sesión
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'reports'}
            onClick={() => setActiveTab('reports')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              activeTab === 'reports'
                ? 'bg-[#004c4c] text-white'
                : 'text-[#607976] hover:bg-[#f1f7f6]'
            }`}
          >
            <BarChart3 size={16} /> Reportes de progreso
          </button>
        </div>

        {activeTab === 'reports' && (
          <ExportPdfButton
            documentTitle={`MatCom-Progreso-${clientName}`}
          />
        )}
      </div>

      {activeTab === 'log' && (
        <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
          <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-[#eaf5f3] text-[#008d82]">
                <PlusCircle size={20} />
              </span>
              <div>
                <h2 className="font-bold text-[#214c48]">
                  Registrar sesión ejecutada
                </h2>
                <p className="mt-0.5 text-xs text-[#91a29f]">
                  Marca los ejercicios completados de tu rutina
                </p>
              </div>
            </div>

            {!selectedRoutine ? (
              <p className="py-8 text-center text-sm text-[#91a29f]">
                No tienes rutinas asignadas para registrar sesiones.
              </p>
            ) : (
              <form onSubmit={handleLogSubmit} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="text-xs font-semibold text-[#52716d]">
                    <span className="mb-2 block">Rutina ejecutada</span>
                    <CustomSelect
                      value={String(selectedRoutine.id)}
                      placeholder="Selecciona una rutina"
                      options={routines.map((item) => ({
                        value: String(item.id),
                        label: item.isActive
                          ? `${item.name} (Activa)`
                          : item.name,
                      }))}
                      onChange={(value) => {
                        setRoutineId(value)
                        setCompletedMap({})
                      }}
                    />
                  </div>

                  <label className="block text-xs font-semibold text-[#52716d]">
                    <span className="mb-2 block">Duración total (minutos)</span>
                    <NumberField
                      name="durationMinutes"
                      value={durationMinutes}
                      onChange={setDurationMinutes}
                    />
                  </label>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#52716d]">
                      Ejercicios realizados ({completedPreviewCount}/
                      {routineExercises.length})
                    </span>
                    <span className="font-bold text-[#008d82]">
                      Cumplimiento estimado: {previewRate}%
                    </span>
                  </div>

                  {routineExercises.length === 0 ? (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                      Esta rutina aún no tiene ejercicios definidos en bloques.
                    </p>
                  ) : (
                    <div className="space-y-2 rounded-xl border border-[#dce8e7] bg-[#fbfdfd] p-3">
                      {routineExercises.map((exercise) => {
                        const checked = isExerciseCompleted(exercise.exerciseId)
                        return (
                          <label
                            key={exercise.exerciseId}
                            className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${
                              checked
                                ? 'border-[#9cd5ce] bg-[#eaf5f3]/70 text-[#124744]'
                                : 'border-[#edf2f1] bg-white text-[#718783]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  toggleExerciseCompletion(exercise.exerciseId)
                                }
                                className="size-4 accent-[#008d82]"
                              />
                              <span className="font-semibold">
                                {exercise.exerciseName}
                              </span>
                            </div>
                            <span className="text-xs text-[#78908d]">
                              {exercise.intensity}
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>

                <label className="block text-xs font-semibold text-[#52716d]">
                  Notas de la sesión (opcional)
                  <textarea
                    rows={3}
                    maxLength={250}
                    value={overallNotes}
                    onChange={(event) => setOverallNotes(event.target.value)}
                    placeholder="Sensaciones, fatiga, pesos utilizados o comentarios..."
                    className="mt-2 w-full resize-none rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
                  />
                </label>

                {logError && (
                  <p
                    role="alert"
                    className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
                  >
                    {logError}
                  </p>
                )}

                {logSuccess && (
                  <p
                    role="status"
                    className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
                  >
                    <CheckCircle2 size={15} className="shrink-0" />
                    {logSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isLoggingSession || routineExercises.length === 0}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#004c4c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#00645d] disabled:opacity-60 sm:w-auto"
                >
                  <CheckCircle2 size={16} />
                  {isLoggingSession ? 'Guardando sesión…' : 'Guardar sesión'}
                </button>
              </form>
            )}
          </section>

          <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
            <h3 className="font-bold text-[#214c48]">Sesiones recientes</h3>
            <p className="mt-1 text-xs text-[#91a29f]">
              Registro cronológico de tus entrenamientos
            </p>

            {sessions.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#91a29f]">
                Aún no has registrado ninguna sesión.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {sessions.slice(0, 6).map((session) => (
                  <article
                    key={session.id}
                    className="rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#214c48]">
                        {session.routineName}
                      </h4>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          session.completionRate >= 80
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {session.completionRate}% completado
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#78908d]">
                      <span>{session.programName}</span>
                      <span>·</span>
                      <span>{formatDate(session.executedAt)}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} /> {session.durationMinutes} min
                      </span>
                    </div>

                    {session.overallNotes && (
                      <p className="mt-2 text-xs text-[#52716d]">
                        {session.overallNotes}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="hidden border-b border-[#dce8e7] pb-4 print:block">
            <h2 className="text-xl font-extrabold text-[#004c4c]">
              MatCom Bench Press · Reporte de Progreso
            </h2>
            <p className="mt-1 text-xs text-[#52716d]">
              Cliente: {clientName} · Programa: {selectedProgramName} · Rutina:{' '}
              {selectedFilterRoutineName} · Emitido el{' '}
              {new Date().toISOString().slice(0, 10)}
            </p>
          </div>

          <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e3ecea] bg-white p-5 lg:flex-row lg:items-center sm:p-6">
            <div>
              <h2 className="font-bold text-[#214c48]">
                Progreso por programa y rutina
              </h2>
              <p className="mt-1 text-xs text-[#91a29f]">
                Filtra tus métricas por programa o rutina y ordena cualquier
                columna
              </p>
            </div>

            <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-auto lg:min-w-120 print:hidden">
              <CustomSelect
                value={selectedProgramId ? String(selectedProgramId) : ''}
                placeholder="Todos los programas"
                ariaLabel="Filtrar reporte por programa"
                options={[
                  { value: '', label: 'Todos los programas' },
                  ...enrolledPrograms.map((program) => ({
                    value: String(program.programId),
                    label: program.programName,
                  })),
                ]}
                onChange={(value) =>
                  void onFilterProgress({
                    programId: value ? Number(value) : undefined,
                    routineId: selectedRoutineId,
                  })
                }
              />

              <CustomSelect
                value={selectedRoutineId ? String(selectedRoutineId) : ''}
                placeholder="Todas las rutinas"
                ariaLabel="Filtrar reporte por rutina"
                options={[
                  { value: '', label: 'Todas las rutinas' },
                  ...routines.map((routine) => ({
                    value: String(routine.id),
                    label: routine.name,
                  })),
                ]}
                onChange={(value) =>
                  void onFilterProgress({
                    programId: selectedProgramId,
                    routineId: value ? Number(value) : undefined,
                  })
                }
              />
            </div>
          </section>

          {progressReport && (
            <>
              <section className="grid gap-4 sm:grid-cols-3">
                <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                  <p className="text-xs font-semibold text-[#78908d]">
                    Sesiones en el periodo
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#164b47]">
                    {progressReport.totalSessions}
                  </p>
                </article>
                <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                  <p className="text-xs font-semibold text-[#78908d]">
                    Finalización promedio
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#008d82]">
                    {progressReport.averageCompletionRate}%
                  </p>
                </article>
                <article className="rounded-2xl border border-[#e3ecea] bg-white p-5">
                  <p className="text-xs font-semibold text-[#78908d]">
                    Tiempo acumulado
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#164b47]">
                    {progressReport.totalMinutes} min
                  </p>
                </article>
              </section>

              <section className="grid gap-6 lg:grid-cols-2">
                <IntensityCompletionChart
                  metrics={progressReport.byIntensity}
                />
                <SessionEvolutionChart history={progressReport.history} />
              </section>

              <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
                <div className="mb-4">
                  <h3 className="font-bold text-[#214c48]">
                    Detalle tabular de desempeño
                  </h3>
                  <p className="mt-1 text-xs text-[#91a29f]">
                    Haz clic en los encabezados para ordenar los resultados
                  </p>
                </div>

                {sortedHistory.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#91a29f]">
                    No hay sesiones registradas para los filtros seleccionados.
                  </p>
                ) : (
                  <ScrollArea className="overflow-x-auto">
                    <table className="w-full min-w-160 text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                          {(
                            [
                              ['executedAt', 'Fecha'],
                              ['routineName', 'Rutina'],
                              ['programName', 'Programa'],
                              ['durationMinutes', 'Duración'],
                              ['completedCount', 'Ejercicios'],
                              ['completionRate', 'Finalización'],
                            ] as const
                          ).map(([column, label]) => (
                            <th key={column} className="px-3 py-3 font-bold">
                              <button
                                type="button"
                                onClick={() => handleSort(column)}
                                className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                              >
                                <span>{label}</span>
                                {renderSortIcon(column)}
                              </button>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sortedHistory.map((row) => (
                          <tr
                            key={row.sessionId}
                            className="border-b border-[#f0f4f3] last:border-0"
                          >
                            <td className="px-3 py-3.5 text-[#718783]">
                              {formatDate(row.executedAt)}
                            </td>
                            <td className="px-3 py-3.5 font-semibold text-[#315652]">
                              {row.routineName}
                            </td>
                            <td className="px-3 py-3.5 text-[#718783]">
                              {row.programName}
                            </td>
                            <td className="px-3 py-3.5 text-[#718783]">
                              {row.durationMinutes} min
                            </td>
                            <td className="px-3 py-3.5 text-[#718783]">
                              {row.completedCount}/{row.totalCount}
                            </td>
                            <td className="px-3 py-3.5">
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                  row.completionRate >= 80
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {row.completionRate}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </ScrollArea>
                )}
              </section>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default ClientSessions