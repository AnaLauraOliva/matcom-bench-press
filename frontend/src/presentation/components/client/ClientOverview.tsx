import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  BicepsFlexed,
  BookOpen,
  CheckCircle2,
  Clock,
  Dumbbell,
  Layers,
  Sparkles,
  User,
} from 'lucide-react'

import type { ClientProfile } from '../../../domain/entities/ClientProfile'
import type {
  ClientProgressReport,
  ClientRoutine,
  WorkoutSession,
} from '../../../domain/entities/ClientTraining'
import { formatDate } from '../../utils/formatDate'
import ScrollArea from '../common/ScrollArea'
import type { ClientSection } from './clientNavigation'
import { extractRoutineExercises } from '../../utils/extractRoutineExercises'

type ClientOverviewProps = {
  profile: ClientProfile | null
  activeRoutine: ClientRoutine | null
  sessions: WorkoutSession[]
  progressReport: ClientProgressReport | null
  pendingAdjustmentsCount: number
  onNavigate: (section: ClientSection) => void
}

type OverviewSortColumn =
  | 'routineName'
  | 'executedAt'
  | 'durationMinutes'
  | 'completionRate'

const OVERVIEW_SORT_STRATEGIES: Record<
  OverviewSortColumn,
  (a: WorkoutSession, b: WorkoutSession) => number
> = {
  routineName: (a, b) => a.routineName.localeCompare(b.routineName),
  executedAt: (a, b) => a.executedAt.localeCompare(b.executedAt),
  durationMinutes: (a, b) => a.durationMinutes - b.durationMinutes,
  completionRate: (a, b) => a.completionRate - b.completionRate,
}

type QuickActionProps = {
  icon: typeof Dumbbell
  label: string
  onClick: () => void
}

function QuickAction({ icon: Icon, label, onClick }: QuickActionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-[#52716d] transition hover:bg-[#f1f7f6] hover:text-[#00645d]"
    >
      <span className="grid size-8 place-items-center rounded-lg bg-[#edf7f5] text-[#008d82]">
        <Icon size={16} />
      </span>
      <span className="flex-1">{label}</span>
      <ArrowRight size={15} className="text-[#9bb2ae]" />
    </button>
  )
}

/**
 * Vista de resumen del cliente con métricas principales, acceso directo
 * a su rutina activa, accesos rápidos y sesiones recientes ordenables.
 */
function ClientOverview({
  profile,
  activeRoutine,
  sessions,
  progressReport,
  pendingAdjustmentsCount,
  onNavigate,
}: ClientOverviewProps) {
  const [sortColumn, setSortColumn] = useState<OverviewSortColumn>('executedAt')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')

  const activeProgramsCount =
    profile?.enrolledPrograms.filter((program) => program.state === 'Activo')
      .length ?? 0

  const activeRoutineExercisesCount = activeRoutine
    ? extractRoutineExercises(activeRoutine).length
    : 0

  const metrics = [
    {
      label: 'Programas inscritos',
      value: activeProgramsCount,
      icon: BookOpen,
      note: 'En estado Activo',
    },
    {
      label: 'Sesiones registradas',
      value: progressReport?.totalSessions ?? sessions.length,
      icon: Activity,
      note: 'Histórico acumulado',
    },
    {
      label: 'Tasa de finalización',
      value: `${progressReport?.averageCompletionRate ?? 0}%`,
      icon: CheckCircle2,
      note: 'Promedio de cumplimiento',
    },
    {
      label: 'Tiempo entrenado',
      value: `${progressReport?.totalMinutes ?? 0} min`,
      icon: Clock,
      note: 'Duración acumulada',
    },
  ]

  const recentSessions = useMemo(() => {
    const comparator = OVERVIEW_SORT_STRATEGIES[sortColumn]
    const factor = sortDirection === 'asc' ? 1 : -1
    return [...sessions.slice(0, 3)].sort(
      (a, b) => comparator(a, b) * factor,
    )
  }, [sessions, sortColumn, sortDirection])

  const handleSort = (column: OverviewSortColumn) => {
    if (sortColumn === column) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortColumn(column)
      setSortDirection(column === 'executedAt' ? 'desc' : 'asc')
    }
  }

  const renderSortIcon = (column: OverviewSortColumn) => {
    if (sortColumn !== column) {
      return <ArrowUpDown size={12} className="text-[#9bb2ae]" />
    }
    return sortDirection === 'asc' ? (
      <ArrowUp size={12} className="text-[#00645d]" />
    ) : (
      <ArrowDown size={12} className="text-[#00645d]" />
    )
  }

  return (
    <div className="space-y-7">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon
          return (
            <article
              key={metric.label}
              className="rounded-2xl border border-[#e3ecea] bg-white p-5 shadow-[0_3px_14px_rgba(0,76,76,0.025)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#78908d]">
                  {metric.label}
                </span>
                <span className="grid size-9 place-items-center rounded-xl bg-[#eaf5f3] text-[#008d82]">
                  <Icon size={18} />
                </span>
              </div>
              <p className="mt-4 text-3xl font-extrabold tracking-tight text-[#164b47]">
                {metric.value}
              </p>
              <p className="mt-1 text-xs text-[#91a29f]">{metric.note}</p>
            </article>
          )
        })}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <article className="overflow-hidden rounded-2xl bg-[#004c4c] p-6 text-white sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-[#b7e8e1]">
                <Sparkles size={13} />
                {activeRoutine
                  ? 'RUTINA ACTIVA DISPONIBLE'
                  : 'PLAN DE ENTRENAMIENTO'}
              </span>

              <h2 className="mt-5 text-2xl font-bold leading-tight sm:text-[27px]">
                {activeRoutine
                  ? activeRoutine.name
                  : 'Aún no tienes una rutina asignada'}
              </h2>

              <p className="mt-3 max-w-lg text-sm leading-6 text-[#c2d9d6]">
                {activeRoutine
                  ? `${activeRoutine.programNames.join(', ') || 'Plan personalizado'} · Entrenador: ${activeRoutine.creatorName} · ${activeRoutineExercisesCount} ejercicios distribuidos en ${activeRoutine.blocks.length} bloques.`
                  : 'Cuando tu entrenador asigne una rutina aprobada para tus programas inscritos, aparecerá aquí lista para ejecutar.'}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('routines')}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#00534e] transition hover:bg-[#e8f4f2]"
                >
                  Consultar rutina <ArrowRight size={16} />
                </button>

                {activeRoutine && (
                  <button
                    type="button"
                    onClick={() => onNavigate('sessions')}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/20"
                  >
                    Registrar sesión
                  </button>
                )}
              </div>
            </div>

            <div className="hidden size-16 shrink-0 place-items-center rounded-2xl bg-white/10 text-[#b2d8d8] sm:grid">
              <Dumbbell size={31} />
            </div>
          </div>
        </article>

        <article className="rounded-2xl border border-[#e3ecea] bg-white p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#214c48]">Accesos rápidos</h2>
              <p className="mt-1 text-xs text-[#91a29f]">Acciones frecuentes</p>
            </div>
            <ArrowDownRight size={18} className="text-[#9bb2ae]" />
          </div>

          <div className="mt-5 space-y-2">
            <QuickAction
              icon={Dumbbell}
              label={
                pendingAdjustmentsCount > 0
                  ? `Mi rutina y ajustes (${pendingAdjustmentsCount})`
                  : 'Ver bloques de mi rutina'
              }
              onClick={() => onNavigate('routines')}
            />
            <QuickAction
              icon={Layers}
              label="Explorar programas del gimnasio"
              onClick={() => onNavigate('programs')}
            />
            <QuickAction
              icon={BicepsFlexed}
              label="Consultar banco de ejercicios"
              onClick={() => onNavigate('exercises')}
            />
            <QuickAction
              icon={Activity}
              label="Registrar sesión o ver reportes"
              onClick={() => onNavigate('sessions')}
            />
            <QuickAction
              icon={User}
              label="Editar mi perfil"
              onClick={() => onNavigate('profile')}
            />
          </div>
        </article>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <article className="rounded-2xl border border-[#e3ecea] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#214c48]">Sesiones recientes</h2>
              <p className="mt-1 text-xs text-[#91a29f]">
                Últimas ejecuciones registradas
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sessions')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#008d82] hover:text-[#005c55]"
            >
              Ver historial y reportes <ArrowRight size={14} />
            </button>
          </div>

          {recentSessions.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#91a29f]">
              Todavía no has registrado sesiones de entrenamiento.
            </p>
          ) : (
            <ScrollArea className="overflow-x-auto">
              <table className="w-full min-w-120 text-left text-sm">
                <thead>
                  <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                    {(
                      [
                        ['routineName', 'Rutina'],
                        ['executedAt', 'Fecha'],
                        ['durationMinutes', 'Duración'],
                        ['completionRate', 'Cumplimiento'],
                      ] as const
                    ).map(([column, label]) => (
                      <th key={column} className="px-3 py-3 font-bold">
                        <button
                          type="button"
                          onClick={() => handleSort(column)}
                          className="inline-flex items-center gap-1 uppercase hover:text-[#004c4c]"
                        >
                          <span>{label}</span>
                          {renderSortIcon(column)}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recentSessions.map((session) => (
                    <tr
                      key={session.id}
                      className="border-b border-[#f0f4f3] last:border-0"
                    >
                      <td className="px-3 py-4">
                        <p className="font-semibold text-[#315652]">
                          {session.routineName}
                        </p>
                        <p className="text-xs text-[#829693]">
                          {session.programName}
                        </p>
                      </td>
                      <td className="px-3 py-4 text-[#718783]">
                        {formatDate(session.executedAt)}
                      </td>
                      <td className="px-3 py-4 text-[#718783]">
                        {session.durationMinutes} min
                      </td>
                      <td className="px-3 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            session.completionRate >= 80
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {session.completionRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>
          )}
        </article>

        <article className="rounded-2xl border border-[#e3ecea] bg-white p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#214c48]">Tus programas</h2>
              <p className="mt-1 text-xs text-[#91a29f]">
                Inscripciones registradas
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('programs')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#008d82] hover:text-[#005c55]"
            >
              Explorar todos <ArrowRight size={14} />
            </button>
          </div>

          {!profile || profile.enrolledPrograms.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#91a29f]">
              No estás inscrito en programas actualmente.
            </p>
          ) : (
            <div className="space-y-3">
              {profile.enrolledPrograms.map((program) => (
                <div
                  key={program.programId}
                  className="rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#214c48]">
                      {program.programName}
                    </h3>
                    <span className="rounded-full bg-[#eaf5f3] px-2.5 py-0.5 text-[11px] font-semibold text-[#00645d]">
                      {program.state}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-[#718783]">
                    {program.programObjective}
                  </p>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </div>
  )
}

export default ClientOverview