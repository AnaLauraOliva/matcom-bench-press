import { useMemo, useState } from 'react'
import { Eye, FileText, SlidersHorizontal } from 'lucide-react'

import type { ClientProgramEnrollment } from '../../../../domain/entities/ClientAssignment'
import type { RoutineAdjustmentRequest } from '../../../../domain/entities/RoutineAdjustmentRequest'
import type { RoutineSummary } from '../../../../domain/entities/Routine'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'
import { formatDate } from '../../../utils/formatDate'
import { useRoutineStructure } from '../../../hooks/useRoutineStructure'

import DescriptionDialog from '../../common/DescriptionDialog'
import ScrollArea from '../../common/ScrollArea'
import SectionCard from '../../common/SectionCard'
import RoutineStructureDialog from '../routines/RoutineStructureDialog'
import RoutineEditor from '../editor/RoutineEditor'
import type { Exercise } from '../../../../domain/entities/Exercise'
import { createRoutineRepository } from '../../../../infrastructure/repositories/routines/routineRepositoryFactory'

const routineRepository = createRoutineRepository()

/** Solicitud de ajuste con la sede, el programa y la rutina ya resueltos. */
type AdjustmentRequestRow = RoutineAdjustmentRequest & {
  locationName: string
  programName: string
  routine: RoutineSummary | null
}

/**
 * Lista las solicitudes de ajuste abiertas del entrenador y permite consultar
 * la estructura de la rutina implicada.
 */
function AdjustmentRequestsSection({
  requests,
  enrollments,
  programs,
  routines,
  exercises,
  onAdjusted,
  onAdjustmentMappingSaved,
}: {
  requests: RoutineAdjustmentRequest[]
  enrollments: ClientProgramEnrollment[]
  programs: TrainingProgramSummary[]
  routines: RoutineSummary[]
  exercises: Exercise[]
  onAdjusted?: () => void
  /** Se invoca cuando se guarda una rutina ajustada, con el id de la nueva
   *  rutina y el id de la solicitud de ajuste que la originó. */
  onAdjustmentMappingSaved?: (routineId: number, adjustmentRequestId: number) => void
}) {
  const { selected, open, close } = useRoutineStructure()
  const [reasonRow, setReasonRow] = useState<AdjustmentRequestRow | null>(null)
  const [editingRow, setEditingRow] = useState<AdjustmentRequestRow | null>(null)
  const [editingStructure, setEditingStructure] = useState<import('../../../../domain/entities/Routine').RoutineStructure | null>(null)
  const [loadingEditor, setLoadingEditor] = useState(false)
  const [editorError, setEditorError] = useState<string | null>(null)

  const openEditor = async (row: AdjustmentRequestRow) => {
    if (!row.routine) return
    setEditingRow(row)
    setEditingStructure(null)
    setEditorError(null)
    setLoadingEditor(true)
    try {
      const structure = await routineRepository.getStructure(row.routine.id)
      setEditingStructure(structure)
    } catch {
      setEditorError('No se pudo cargar la estructura de la rutina. No se abrirá el editor para evitar crear un ajuste incompleto.')
      setEditingRow(null)
    } finally {
      setLoadingEditor(false)
    }
  }

  const rows = useMemo<AdjustmentRequestRow[]>(
    () =>
      requests.map((request) => {
        const routine = routines.find((item) => item.id === request.routineId) ?? null
        const clientEnrollments = enrollments.filter(
          (enrollment) => enrollment.clientId === request.clientId,
        )
        const enrollment =
          clientEnrollments.find((item) => routine?.programNames.includes(item.programName)) ??
          clientEnrollments[0]
        const program =
          (enrollment && programs.find((item) => item.id === enrollment.programId)) ??
          (routine && programs.find((item) => routine.programNames.includes(item.name))) ??
          null

        return {
          ...request,
          programName: enrollment?.programName ?? program?.name ?? '—',
          locationName: enrollment?.locationName ?? '—',
          routine,
        }
      }),
    [requests, enrollments, programs, routines],
  )

  return (
    <SectionCard>
      <div className="mb-5">
        <h2 className="font-bold text-[#214c48]">Solicitudes de ajuste</h2>
        <p className="mt-1 text-xs text-[#91a29f]">
          {rows.length === 1
            ? '1 solicitud abierta'
            : `${rows.length} solicitudes abiertas`}
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="py-12 text-center text-sm text-[#91a29f]">
          No tienes solicitudes de ajuste pendientes.
        </p>
      ) : (
        <ScrollArea className="overflow-x-auto">
          <table className="w-full min-w-200 text-left text-sm">
            <thead>
              <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                <th className="px-3 py-3 font-bold">Cliente</th>
                <th className="px-3 py-3 font-bold">Sede</th>
                <th className="px-3 py-3 font-bold">Programa</th>
                <th className="px-3 py-3 font-bold">Rutina</th>
                <th className="px-3 py-3 font-bold">Motivo</th>
                <th className="px-3 py-3 font-bold">Fecha</th>
                <th className="px-3 py-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const routine = row.routine

                return (
                  <tr key={row.id} className="border-b border-[#f0f4f3] last:border-0">
                    <td className="px-3 py-4 font-semibold text-[#315652]">{row.clientName}</td>
                    <td className="px-3 py-4 text-[#718783]">{row.locationName}</td>
                    <td className="px-3 py-4 text-[#718783]">{row.programName}</td>
                    <td className="px-3 py-4">
                      {routine ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-[#718783]">{row.routineName}</span>
                          <button
                            type="button"
                            aria-label={`Ver la estructura de ${row.routineName}`}
                            onClick={() => void open(routine)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                          >
                            <Eye size={15} />
                            Ver
                          </button>
                        </div>
                      ) : (
                        <span className="text-[#718783]">{row.routineName}</span>
                      )}
                    </td>
                    <td className="px-3 py-4">
                      {row.reason ? (
                        <button
                          type="button"
                          aria-label={`Ver el motivo de ${row.clientName}`}
                          onClick={() => setReasonRow(row)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                        >
                          <FileText size={15} />
                          Ver motivo
                        </button>
                      ) : (
                        <span className="text-[#91a29f]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-4 text-[#91a29f]">{formatDate(row.date)}</td>
                    <td className="px-3 py-4">
                      <button
                        type="button"
                        disabled={!routine || loadingEditor}
                        onClick={() => void openEditor(row)}
                        title={!routine ? 'No se encontró la rutina original' : 'Crear una nueva rutina ajustada'}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c] disabled:cursor-not-allowed disabled:text-[#b3c1bf]"
                      >
                        <SlidersHorizontal size={15} />
                        {loadingEditor && editingRow?.id === row.id ? 'Cargando…' : 'Ajustar'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>
      )}

      {selected && (
        <RoutineStructureDialog
          routineName={selected.routineName}
          structure={selected.structure}
          isLoading={selected.structure === null && !selected.error}
          error={selected.error}
          onClose={close}
        />
      )}

      {editorError && <p role="alert" className="mt-3 text-sm text-rose-700">{editorError}</p>}

      {editingRow?.routine && editingStructure && (
        <RoutineEditor
          open={true}
          mode="adjust"
          routine={{
            id: editingRow.routine.id,
            name: editingRow.routine.name,
            programNames: editingRow.routine.programNames,
          }}
          adjustmentRequestId={editingRow.id}
          adjustmentRequestState={editingRow.state}
          structure={editingStructure}
          exercises={exercises}
          programs={programs}
          onClose={() => {
            setEditingRow(null)
            setEditingStructure(null)
          }}
          onSave={(routineId) => {
            setEditingRow(null)
            setEditingStructure(null)
            onAdjusted?.()
            if (editingRow && onAdjustmentMappingSaved) {
              onAdjustmentMappingSaved(routineId, editingRow.id)
            }
          }}
        />
      )}

      {reasonRow && (
        <DescriptionDialog
          title={reasonRow.routineName}
          subtitle="Motivo de la solicitud de ajuste"
          description={reasonRow.reason ?? ''}
          onClose={() => setReasonRow(null)}
        />
      )}
    </SectionCard>
  )
}

export default AdjustmentRequestsSection
