import { ClipboardCheck, Eye, Trash2 } from 'lucide-react'

import type { RoutineSummary, RoutineValidationStatus } from '../../../../domain/entities/Routine'
import { formatDate } from '../../../utils/formatDate'

import ScrollArea from '../../common/ScrollArea'

const STATUS_STYLES: Record<RoutineValidationStatus, string> = {
  Aprobada: 'bg-emerald-50 text-emerald-700',
  Pendiente: 'bg-amber-50 text-amber-700',
  Rechazada: 'bg-rose-50 text-rose-700',
}

/**
 * Tabla de rutinas visibles con el acceso a la estructura de cada una.
 *
 * La sección de Rutinas muestra estado, clientes, la acción "Ver" y una
 * columna final de eliminar; la de validación oculta esas columnas y ofrece
 * la acción "Validar".
 */
function RoutineListTable({
  routines,
  creatorId,
  onViewStructure,
  onValidate,
  onDelete,
  canDelete,
  showStatus = true,
  showClients = true,
}: {
  routines: RoutineSummary[]
  creatorId: number
  onViewStructure?: (routineId: number) => void
  onValidate?: (routineId: number) => void
  onDelete?: (routineId: number) => void
  canDelete?: (routine: RoutineSummary) => boolean
  showStatus?: boolean
  showClients?: boolean
}) {
  const showAction = Boolean(onViewStructure || onValidate)

  /** Motivo por el que no se puede borrar una rutina, o undefined si sí se puede. */
  const deleteBlockedReason = (routine: RoutineSummary): string | undefined => {
    if (canDelete?.(routine)) return undefined
    return routine.assignedClientsCount > 0
      ? 'No se puede borrar estando asignada a clientes'
      : 'No tienes permiso para borrar esta rutina'
  }

  return (
    <ScrollArea className="overflow-x-auto">
      <table className="w-full min-w-200 text-left text-sm">
        <thead>
          <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
            <th className="px-3 py-3 font-bold">Rutina</th>
            <th className="px-3 py-3 font-bold">Programa</th>
            <th className="px-3 py-3 font-bold">Creador</th>
            {showStatus && <th className="px-3 py-3 font-bold">Estado</th>}
            <th className="px-3 py-3 font-bold">Fecha</th>
            {showClients && <th className="px-3 py-3 font-bold">Clientes asignados</th>}
            {showAction && (
              <th className="px-3 py-3 font-bold">{onViewStructure ? 'Estructura' : ''}</th>
            )}
            {onDelete && <th className="px-3 py-3" />}
          </tr>
        </thead>
        <tbody>
          {routines.map((routine) => (
            <tr key={routine.id} className="border-b border-[#f0f4f3] last:border-0">
              <td className="px-3 py-4 font-semibold text-[#315652]">{routine.name}</td>
              <td className="px-3 py-4 text-[#718783]">{routine.programNames.join(', ') || '—'}</td>
              <td className="px-3 py-4 text-[#718783]">
                {routine.idCreator === creatorId ? (
                  <span className="inline-flex rounded-full bg-[#e8f4f2] px-2.5 py-1 text-xs font-semibold text-[#00645d]">
                    Tú
                  </span>
                ) : (
                  routine.creatorName
                )}
              </td>
              {showStatus && (
                <td className="px-3 py-4">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[routine.validationStatus]}`}>
                    {routine.validationStatus}
                  </span>
                </td>
              )}
              <td className="px-3 py-4 text-[#91a29f]">{formatDate(routine.date)}</td>
              {showClients && (
                <td className="px-3 py-4 text-[#718783]">{routine.assignedClientsCount}</td>
              )}
              {showAction && (
                <td className="px-3 py-4">
                  {onValidate && (
                    <button
                      type="button"
                      onClick={() => onValidate(routine.id)}
                      aria-label={`Validar ${routine.name}`}
                      title="Validar rutina"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                    >
                      Validar
                      <ClipboardCheck size={15} />
                    </button>
                  )}
                  {onViewStructure && (
                    <button
                      type="button"
                      onClick={() => onViewStructure(routine.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                    >
                      <Eye size={15} />
                      Ver
                    </button>
                  )}
                </td>
              )}
              {onDelete && (
                <td className="px-3 py-4">
                  <button
                    type="button"
                    disabled={!canDelete?.(routine)}
                    title={deleteBlockedReason(routine)}
                    onClick={() => onDelete(routine.id)}
                    aria-label={`Eliminar ${routine.name}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 transition hover:text-rose-700 disabled:cursor-not-allowed disabled:text-[#b3c1bf]"
                  >
                    <Trash2 size={15} />
                    Eliminar
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollArea>
  )
}

export default RoutineListTable
