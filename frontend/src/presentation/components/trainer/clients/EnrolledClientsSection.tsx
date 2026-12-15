import { useState } from 'react'
import { Activity, Eye } from 'lucide-react'

import type { ClientProgramEnrollment } from '../../../../domain/entities/ClientAssignment'
import type { RoutineSummary } from '../../../../domain/entities/Routine'
import {
  attendsProgram,
  type TrainingProgramSummary,
} from '../../../../domain/entities/TrainingProgram'
import { formatDate } from '../../../utils/formatDate'
import { useRoutineStructure } from '../../../hooks/useRoutineStructure'

import CustomSelect from '../../common/CustomSelect'
import ScrollArea from '../../common/ScrollArea'
import SectionCard from '../../common/SectionCard'
import RoutineStructureDialog from '../routines/RoutineStructureDialog'

const STATE_STYLES: Record<string, string> = {
  Activo: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Inactivo: 'border-slate-200 bg-slate-50 text-slate-600',
  Completado: 'border-sky-200 bg-sky-50 text-sky-700',
}

/** Estilo neutro para estados que el frontend todavía no conoce. */
function stateClassName(state: string): string {
  return STATE_STYLES[state] ?? 'border-[#e3ecea] bg-[#f8fbfa] text-[#52716d]'
}

/**
 * Lista los clientes con rutina asignada en los programas que atiende el
 * entrenador, con su estado de inscripción y una fila por rutina. Permite
 * consultar la estructura de cada rutina en un diálogo.
 */
function EnrolledClientsSection({
  enrollments,
  programs,
  routines,
  onViewProgress,
}: {
  enrollments: ClientProgramEnrollment[]
  programs: TrainingProgramSummary[]
  routines: RoutineSummary[]
  onViewProgress: (clientId: number, programId: number, routineId: number) => void
}) {
  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(null)
  const { selected: selectedStructure, open, close } = useRoutineStructure()

  const attendedPrograms = programs.filter(attendsProgram)
  const activeProgram =
    attendedPrograms.find((program) => program.id === selectedProgramId) ?? attendedPrograms[0]

  const visibleEnrollments = activeProgram
    ? enrollments.filter(
        (enrollment) =>
          enrollment.programId === activeProgram.id && enrollment.routines.length > 0,
      )
    : []

  // Una fila por rutina asignada; las parejas sin rutina conservan una fila.
  const routineRows = visibleEnrollments.flatMap<{
    enrollment: ClientProgramEnrollment
    routine: RoutineSummary | null
  }>((enrollment) => {
    const assigned = routines.filter((routine) =>
      enrollment.routines.some((assignedRoutine) => assignedRoutine.id === routine.id),
    )

    return assigned.length === 0
      ? [{ enrollment, routine: null }]
      : assigned.map((routine) => ({ enrollment, routine }))
  })

  return (
    <SectionCard>
      <div className="mb-5">
        <h2 className="font-bold text-[#214c48]">Clientes inscritos</h2>
        <p className="mt-1 text-xs text-[#91a29f]">
          {visibleEnrollments.length}{' '}
          {visibleEnrollments.length === 1
            ? 'cliente con rutina asignada'
            : 'clientes con rutina asignada'}
          {activeProgram ? ` en «${activeProgram.name}»` : ''}
        </p>
      </div>

      {attendedPrograms.length === 0 ? (
        <p className="py-12 text-center text-sm text-[#91a29f]">
          No tienes programas asignados.
        </p>
      ) : (
        <>
          <div className="mb-5 max-w-xs">
            <CustomSelect
              value={String(activeProgram?.id ?? '')}
              options={attendedPrograms.map((program) => ({
                value: String(program.id),
                label: program.name,
              }))}
              placeholder="Elige un programa"
              ariaLabel="Programa del que ver los clientes inscritos"
              onChange={(value) => setSelectedProgramId(Number(value))}
            />
          </div>

          {visibleEnrollments.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#91a29f]">
              Este programa no tiene clientes con rutina asignada.
            </p>
          ) : (
            <ScrollArea className="overflow-x-auto">
              <table className="w-full min-w-176 text-left text-sm">
                <thead>
                  <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                    <th className="px-3 py-3 font-bold">Cliente</th>
                    <th className="px-3 py-3 font-bold">Sede</th>
                    <th className="px-3 py-3 font-bold">Inscripción</th>
                    <th className="px-3 py-3 font-bold">Estado</th>
                    <th className="px-3 py-3 font-bold">Rutina</th>
                    <th className="px-3 py-3 font-bold">Progreso</th>
                  </tr>
                </thead>
                <tbody>
                  {routineRows.map(({ enrollment, routine }) => {
                    return (
                      <tr
                        key={`${enrollment.clientId}-${enrollment.programId}-${routine?.id ?? 'none'}`}
                        className="border-b border-[#f0f4f3] last:border-0"
                      >
                        <td className="px-3 py-4 font-semibold text-[#315652]">
                          {enrollment.clientName}
                        </td>
                        <td className="px-3 py-4 text-[#718783]">{enrollment.locationName}</td>
                        <td className="px-3 py-4 text-[#91a29f]">
                          {formatDate(enrollment.enrollmentDate)}
                        </td>
                        <td className="px-3 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold ${stateClassName(enrollment.state)}`}
                          >
                            {enrollment.state}
                          </span>
                        </td>
                        <td className="px-3 py-4">
                          {routine ? (
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="text-[#718783]">{routine.name}</span>
                              <button
                                type="button"
                                onClick={() => open(routine)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                              >
                                <Eye size={15} />
                                Ver
                              </button>
                            </div>
                          ) : (
                            <span className="text-[#b3c1bf]">Sin rutina</span>
                          )}
                        </td>
                        <td className="px-3 py-4">
                          <button
                            type="button"
                            disabled={!routine}
                            title={
                              routine
                                ? 'Consultar el progreso del cliente en esta rutina'
                                : 'El cliente no tiene rutina asignada'
                            }
                            onClick={() =>
                              routine &&
                              onViewProgress(
                                enrollment.clientId,
                                enrollment.programId,
                                routine.id,
                              )
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c] disabled:cursor-not-allowed disabled:text-[#b3c1bf]"
                          >
                            <Activity size={15} />
                            Consultar progreso
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </ScrollArea>
          )}
        </>
      )}

      {selectedStructure && (
        <RoutineStructureDialog
          routineName={selectedStructure.routineName}
          structure={selectedStructure.structure}
          isLoading={selectedStructure.structure === null && !selectedStructure.error}
          error={selectedStructure.error}
          onClose={close}
        />
      )}
    </SectionCard>
  )
}

export default EnrolledClientsSection
