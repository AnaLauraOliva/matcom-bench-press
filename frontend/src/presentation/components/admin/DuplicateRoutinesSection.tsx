import { useEffect, useState } from 'react'

import { GetDuplicateRoutines } from '../../../application/use-cases/admin/GetDuplicateRoutines'
import { DeleteRoutine } from '../../../application/use-cases/routines/DeleteRoutine'
import type { DuplicateRoutineGroup } from '../../../domain/entities/DuplicateRoutine'
import type { RoutineSummary } from '../../../domain/entities/Routine'
import { createRoutineRepository } from '../../../infrastructure/repositories/routines/routineRepositoryFactory'
import ConfirmDialog from '../common/ConfirmDialog'
import SectionCard from '../common/SectionCard'

const repository = createRoutineRepository()
const getDuplicateRoutines = new GetDuplicateRoutines(repository)
const deleteRoutine = new DeleteRoutine(repository)

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

function groupKey(group: DuplicateRoutineGroup): string {
  return `${group.name}|${group.programNames.join('|')}`
}

/**
 * Sección del panel admin para revisar y eliminar rutinas repetidas.
 *
 * Solo muestra grupos con dos o más rutinas equivalentes; el alta de nuevas
 * rutinas se controla en el módulo del entrenador.
 */
function DuplicateRoutinesSection() {
  const [groups, setGroups] = useState<DuplicateRoutineGroup[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [pending, setPending] = useState<RoutineSummary | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    let isActive = true

    getDuplicateRoutines
      .execute()
      .then((found) => {
        if (!isActive) return
        setGroups(found)
        setLoadError(null)
      })
      .catch((error) => {
        if (!isActive) return
        setLoadError(
          describeError(error, 'No se pudo cargar el listado de rutinas.'),
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [])

  async function confirmDelete() {
    if (!pending || isBusy) return

    setIsBusy(true)
    setActionError(null)
    const routine = pending

    try {
      await deleteRoutine.execute(routine.id)

      setGroups((current) =>
        current
          .map((group) => ({
            ...group,
            routines: group.routines.filter(
              (item) => item.id !== routine.id,
            ),
          }))
          .filter((group) => group.routines.length > 1),
      )
      setPending(null)
    } catch (error) {
      setActionError(
        describeError(error, 'No se pudo eliminar la rutina.'),
      )
    } finally {
      setIsBusy(false)
    }
  }

  function cancelDelete() {
    setPending(null)
    setActionError(null)
  }

  return (
    <div className="space-y-5">
      <SectionCard>
        <p className="text-sm leading-6 text-[#52716d]">
          Se agrupan las rutinas con el mismo nombre, programas y ejercicios.
          Puedes eliminar las copias; el backend rechazará la baja si la rutina
          tiene clientes asignados activos.
        </p>
      </SectionCard>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {loadError}
        </div>
      )}

      {actionError && !pending && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {actionError}
        </div>
      )}

      {isLoading ? (
        <SectionCard>
          <p className="py-10 text-center text-sm text-[#829693]">
            Buscando rutinas duplicadas…
          </p>
        </SectionCard>
      ) : groups.length === 0 ? (
        <SectionCard>
          <p className="py-10 text-center text-sm text-[#829693]">
            No hay rutinas duplicadas.
          </p>
        </SectionCard>
      ) : (
        groups.map((group) => (
          <SectionCard key={groupKey(group)}>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e3ecea] pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#214c48]">
                  {group.name}
                </h2>
                <p className="mt-1 text-xs text-[#7b928e]">
                  {group.programNames.join(' · ') || 'Sin programas'} ·{' '}
                  {group.exerciseIds.length} ejercicios
                </p>
              </div>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                {group.routines.length} duplicadas
              </span>
            </div>

            <div className="divide-y divide-[#eef3f2]">
              {group.routines.map((routine) => (
                <div
                  key={routine.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#315652]">
                      {routine.creatorName}
                    </p>
                    <p className="text-xs text-[#7b928e]">
                      {routine.date} · {routine.validationStatus} ·{' '}
                      {routine.assignedClientsCount} clientes asignados
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setPending(routine)}
                    className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Eliminar
                  </button>
                </div>
              ))}
            </div>
          </SectionCard>
        ))
      )}

      {pending && (
        <ConfirmDialog
          title="Eliminar rutina duplicada"
          message={`¿Eliminar la rutina "${pending.name}" creada por ${pending.creatorName}? Si está aprobada se dará de baja lógicamente para conservar el historial.`}
          confirmLabel="Eliminar"
          confirmTone="danger"
          errorMessage={actionError}
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
        />
      )}
    </div>
  )
}

export default DuplicateRoutinesSection
