import { ClipboardCheck, Eye } from 'lucide-react'

import type { RoutineSummary, RoutineValidationStatus } from '../../../domain/entities/Routine'

import ScrollArea from '../common/ScrollArea'

const STATUS_STYLES: Record<RoutineValidationStatus, string> = {
  Aprobada: 'bg-emerald-50 text-emerald-700',
  Pendiente: 'bg-amber-50 text-amber-700',
  Rechazada: 'bg-rose-50 text-rose-700',
}

/** Fecha de la rutina sin desplazarla por la zona horaria local. */
function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/**
 * Tabla de rutinas visibles con el acceso a la estructura de cada una.
 *
 * La sección de Rutinas muestra estado, clientes y la acción "Ver"; la de
 * validación oculta esas columnas y ofrece la acción "Validar".
 */
function RoutineListTable({
  routines,
  creatorId,
  onViewStructure,
  onValidate,
  showStatus = true,
  showClients = true,
}: {
  routines: RoutineSummary[]
  creatorId: number
  onViewStructure?: (routineId: number) => void
  onValidate?: (routineId: number) => void
  showStatus?: boolean
  showClients?: boolean
}) {
  const showAction = Boolean(onViewStructure || onValidate)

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
                  {onValidate ? (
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
                  ) : onViewStructure ? (
                    <button
                      type="button"
                      onClick={() => onViewStructure(routine.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                    >
                      <Eye size={15} />
                      Ver
                    </button>
                  ) : null}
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
