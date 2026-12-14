import { useMemo, useState, type FormEvent } from 'react'
import { Activity, BarChart3, CheckCircle2, Clock, PlusCircle } from 'lucide-react'

import type { ClientProgram } from '../../../domain/entities/ClientProfile'
import type {
  ClientProgressReport,
  ClientRoutine,
  ExerciseAbandonmentReport,
  LogWorkoutSessionInput,
  WorkoutSession,
} from '../../../domain/entities/ClientTraining'
import type { ProgressFilters } from '../../hooks/useClientDashboard'
import { formatDate } from '../../utils/formatDate'
import ClientProgressReportView from '../common/ClientProgressReportView'
import CustomSelect from '../common/CustomSelect'
import NumberField from '../common/NumberField'
import { extractRoutineExercises } from './routineBlockStrategies'

type ClientSessionsProps = {
  clientName: string
  routines: ClientRoutine[]
  sessions: WorkoutSession[]
  enrolledPrograms: ClientProgram[]
  progressReport: ClientProgressReport | null
  abandonmentReport?: ExerciseAbandonmentReport | null
  selectedProgramId?: number
  selectedRoutineId?: number
  selectedDateFrom?: string
  selectedDateTo?: string
  isLoggingSession: boolean
  onLogSession: (input: LogWorkoutSessionInput) => Promise<WorkoutSession>
  onFilterProgress: (filters: ProgressFilters) => Promise<void>
}

type SessionsTab = 'log' | 'reports'

/**
 * Gestiona el registro de sesiones ejecutadas ante una rutina activa
 * y delega la pestaña de reportes al componente compartido `ClientProgressReportView`.
 */
function ClientSessions({
  clientName,
  routines,
  sessions,
  enrolledPrograms,
  progressReport,
  abandonmentReport = null,
  selectedProgramId,
  selectedRoutineId,
  selectedDateFrom,
  selectedDateTo,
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
  const [sessionDate, setSessionDate] = useState('')
  const [durationMinutes, setDurationMinutes] = useState('45')
  const [overallNotes, setOverallNotes] = useState('')
  const [completedMap, setCompletedMap] = useState<Record<number, boolean>>({})
  const [exerciseNotesMap, setExerciseNotesMap] = useState<
    Record<number, string>
  >({})
  const [logError, setLogError] = useState<string | null>(null)
  const [logSuccess, setLogSuccess] = useState<string | null>(null)

  const selectedRoutine = useMemo(
    () =>
      routines.find((item) => String(item.id) === routineId) ??
      routines.find((item) => item.isActive) ??
      routines[0] ??
      null,
    [routineId, routines],
  )

  const isRoutineActive =
    selectedRoutine !== null &&
    (selectedRoutine.assignmentState === undefined
      ? selectedRoutine.isActive
      : selectedRoutine.assignmentState === 'Activo')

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

  const todayIso = new Date().toISOString().slice(0, 10)

  const handleLogSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedRoutine || routineExercises.length === 0) return

    setLogError(null)
    setLogSuccess(null)

    try {
      await onLogSession({
        routineId: selectedRoutine.id,
        ...(sessionDate ? { date: sessionDate } : {}),
        durationMinutes: Number(durationMinutes),
        overallNotes,
        exerciseResults: routineExercises.map((exercise) => {
          const note = exerciseNotesMap[exercise.exerciseId]?.trim()
          return {
            exerciseId: exercise.exerciseId,
            exerciseName: exercise.exerciseName,
            intensity: exercise.intensity,
            completed: isExerciseCompleted(exercise.exerciseId),
            ...(note ? { notes: note } : {}),
          }
        }),
      })

      setSessionDate('')
      setOverallNotes('')
      setCompletedMap({})
      setExerciseNotesMap({})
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
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="text-xs font-semibold text-[#52716d] sm:col-span-2">
                    <span className="mb-2 block">Rutina ejecutada</span>
                    <CustomSelect
                      value={String(selectedRoutine.id)}
                      placeholder="Selecciona una rutina"
                      options={routines.map((item) => ({
                        value: String(item.id),
                        label: item.isActive
                          ? `${item.name} (Activa)`
                          : `${item.name} (${item.assignmentState ?? 'Inactiva'})`,
                      }))}
                      onChange={(value) => {
                        setRoutineId(value)
                        setCompletedMap({})
                        setExerciseNotesMap({})
                      }}
                    />
                  </div>

                  <label className="block text-xs font-semibold text-[#52716d]">
                    <span className="mb-2 block">Duración total (min)</span>
                    <NumberField
                      name="durationMinutes"
                      value={durationMinutes}
                      onChange={setDurationMinutes}
                    />
                  </label>
                </div>

                <label className="block text-xs font-semibold text-[#52716d] sm:max-w-xs">
                  Fecha de ejecución (opcional, hoy por defecto)
                  <input
                    type="date"
                    max={todayIso}
                    value={sessionDate}
                    onChange={(event) => setSessionDate(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
                  />
                </label>

                {!isRoutineActive && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    Solo puedes registrar sesiones en rutinas asignadas en estado
                    Activo.
                  </p>
                )}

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
                          <div
                            key={exercise.exerciseId}
                            className={`rounded-lg border px-3 py-2.5 text-sm transition ${
                              checked
                                ? 'border-[#9cd5ce] bg-[#eaf5f3]/70 text-[#124744]'
                                : 'border-[#edf2f1] bg-white text-[#718783]'
                            }`}
                          >
                            <label className="flex cursor-pointer items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    toggleExerciseCompletion(
                                      exercise.exerciseId,
                                    )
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
                            <input
                              type="text"
                              maxLength={200}
                              value={
                                exerciseNotesMap[exercise.exerciseId] ?? ''
                              }
                              onChange={(event) =>
                                setExerciseNotesMap((current) => ({
                                  ...current,
                                  [exercise.exerciseId]: event.target.value,
                                }))
                              }
                              placeholder="Nota opcional del ejercicio..."
                              className="mt-2 w-full rounded-lg border border-[#dce8e7] bg-white/80 px-2.5 py-1.5 text-xs text-[#315652] outline-none focus:border-[#00a699]"
                            />
                          </div>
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
                  disabled={
                    !isRoutineActive ||
                    isLoggingSession ||
                    routineExercises.length === 0
                  }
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
        <ClientProgressReportView
          clientName={clientName}
          programs={enrolledPrograms.map((program) => ({
            id: program.programId,
            name: program.programName,
          }))}
          routines={routines.map((routine) => ({
            id: routine.id,
            name: routine.name,
          }))}
          report={progressReport}
          abandonmentReport={abandonmentReport}
          selectedProgramId={selectedProgramId}
          selectedRoutineId={selectedRoutineId}
          selectedDateFrom={selectedDateFrom}
          selectedDateTo={selectedDateTo}
          onFilterChange={onFilterProgress}
        />
      )}
    </div>
  )
}

export default ClientSessions