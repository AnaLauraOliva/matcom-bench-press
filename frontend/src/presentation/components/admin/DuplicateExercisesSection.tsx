import { useEffect, useMemo, useState } from 'react'
import { Dumbbell } from 'lucide-react'

import { GetDuplicateExercises } from '../../../application/use-cases/admin/GetDuplicateExercises'
import { DeleteExercise } from '../../../application/use-cases/exercises/DeleteExercise'
import {
  describeDuplicateMatch,
  type DuplicateExerciseGroup,
} from '../../../domain/entities/DuplicateExercise'
import type { Exercise } from '../../../domain/entities/Exercise'
import { createExerciseRepository } from '../../../infrastructure/repositories/exercises/exerciseRepositoryFactory'
import ConfirmDialog from '../common/ConfirmDialog'
import ScrollArea from '../common/ScrollArea'
import SearchField from '../common/SearchField'
import SectionCard from '../common/SectionCard'

const repository = createExerciseRepository()
const getDuplicateExercises = new GetDuplicateExercises(repository)
const deleteExercise = new DeleteExercise(repository)

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

function groupKey(group: DuplicateExerciseGroup): string {
  return group.exercises.map((exercise) => exercise.id).join('-')
}

/**
 * Sección del panel admin para revisar todos los ejercicios del banco.
 *
 * Los ejercicios con el mismo nombre o descripción se agrupan juntos, también
 * sin distinguir mayúsculas, tildes ni espacios. El resto se muestra como
 * registros individuales. En los grupos duplicados el ejercicio con menor id se
 * mantiene como referencia; los ejercicios únicos también pueden eliminarse.
 */
function DuplicateExercisesSection() {
  const [groups, setGroups] = useState<DuplicateExerciseGroup[]>([])
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [pending, setPending] = useState<{
    key: string
    exercise: Exercise
  } | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    let isActive = true

    getDuplicateExercises
      .execute()
      .then((found) => {
        if (!isActive) return
        setGroups(found)
        setLoadError(null)
      })
      .catch((error: unknown) => {
        if (!isActive) return
        setLoadError(
          describeError(error, 'No se pudo cargar el banco de ejercicios.'),
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [])

  const visibleGroups = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('es')
    if (!term) return groups

    return groups.filter((group) =>
      [group.name, group.description, ...group.exercises.flatMap((exercise) =>
        exercise.muscleGroups.map((muscleGroup) => muscleGroup.name),
      )].some((value) => value.toLocaleLowerCase('es').includes(term)),
    )
  }, [groups, search])

  async function confirmDelete() {
    if (!pending || isBusy) return

    setIsBusy(true)
    setActionError(null)
    const target = pending

    try {
      await deleteExercise.execute(target.exercise.id)

      setGroups((current) =>
        current
          .map((group) =>
            groupKey(group) === target.key
              ? {
                  ...group,
                  exercises: group.exercises.filter(
                    (exercise) => exercise.id !== target.exercise.id,
                  ),
                }
              : group,
          )
          .filter((group) => group.exercises.length > 0)
          .map((group) =>
            group.exercises.length === 1 && group.matchedBy !== 'unique'
              ? {
                  ...group,
                  name: group.exercises[0].name,
                  description: group.exercises[0].description,
                  matchedBy: 'unique' as const,
                }
              : group,
          ),
      )
      setActionSuccess(
        `Ejercicio «${target.exercise.name.trim()}» eliminado correctamente.`,
      )
      setPending(null)
    } catch (error) {
      setActionError(
        describeError(error, 'No se pudo eliminar el ejercicio.'),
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
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eaf5f3] text-[#008d82]">
              <Dumbbell size={19} />
            </span>
            <div>
              <h2 className="font-bold text-[#214c48]">
                Ejercicios duplicados
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-[#52716d]">
                Se muestran todos los ejercicios del banco. Los que comparten
                nombre o descripción se agrupan juntos sin distinguir
                mayúsculas, tildes ni espacios. En los grupos duplicados se
                conserva el registro con menor id y se elimina el resto; los
                ejercicios sin duplicados también pueden eliminarse. El backend
                rechazará la baja de un ejercicio usado en alguna rutina.
              </p>
            </div>
          </div>
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Buscar por nombre, descripción o grupo muscular"
            ariaLabel="Buscar ejercicios del banco"
          />
        </div>
      </SectionCard>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {loadError}
        </div>
      )}

      {actionSuccess && !pending && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {actionSuccess}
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
            Cargando ejercicios del banco…
          </p>
        </SectionCard>
      ) : groups.length === 0 ? (
        <SectionCard>
          <p className="py-10 text-center text-sm text-[#829693]">
            No hay ejercicios en el banco.
          </p>
        </SectionCard>
      ) : visibleGroups.length === 0 ? (
        <SectionCard>
          <p className="py-10 text-center text-sm text-[#829693]">
            No hay ejercicios que coincidan con la búsqueda.
          </p>
        </SectionCard>
      ) : (
        visibleGroups.map((group) => {
          const key = groupKey(group)
          return (
            <SectionCard key={key}>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e3ecea] pb-4">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-[#214c48]">
                    {group.name}
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-[#7b928e]">
                    {group.description}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={
                      group.matchedBy === 'unique'
                        ? 'rounded-full bg-[#edf7f5] px-3 py-1 text-xs font-bold text-[#08796f]'
                        : 'rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800'
                    }
                  >
                    {describeDuplicateMatch(group.matchedBy)}
                  </span>
                  <span className="rounded-full bg-[#edf7f5] px-3 py-1 text-xs font-bold text-[#08796f]">
                    {group.exercises.length} registros
                  </span>
                </div>
              </div>

              <ScrollArea className="overflow-x-auto">
                <table className="w-full min-w-150 text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                      <th className="px-3 py-3 font-bold">ID</th>
                      <th className="px-3 py-3 font-bold">Nombre</th>
                      <th className="px-3 py-3 font-bold">Clasificación</th>
                      <th className="px-3 py-3 font-bold">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.exercises.map((exercise, index) => {
                      const isReference =
                        group.exercises.length > 1 && index === 0
                      return (
                        <tr
                          key={exercise.id}
                          className="border-b border-[#f0f4f3] last:border-0"
                        >
                          <td className="px-3 py-4 text-[#718783]">
                            {exercise.id}
                          </td>
                          <td className="px-3 py-4 font-semibold text-[#315652]">
                            {exercise.name}
                          </td>
                          <td className="px-3 py-4 text-xs text-[#718783]">
                            {exercise.intensity} · {exercise.types.join(' · ')}
                            <span className="mt-0.5 block">
                              {exercise.muscleGroups
                                .map((muscleGroup) => muscleGroup.name)
                                .join(', ')}
                            </span>
                          </td>
                          <td className="px-3 py-4">
                            {isReference ? (
                              <span className="rounded-full bg-[#edf7f5] px-2.5 py-1 text-xs font-bold text-[#08796f]">
                                Referencia
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setPending({ key, exercise })}
                                className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Eliminar
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </ScrollArea>
            </SectionCard>
          )
        })
      )}

      {pending && (
        <ConfirmDialog
          title={
            groups.find((group) => groupKey(group) === pending.key)?.matchedBy ===
            'unique'
              ? 'Eliminar ejercicio'
              : 'Eliminar ejercicio duplicado'
          }
          message={`¿Eliminar el ejercicio "${pending.exercise.name.trim()}" (id ${pending.exercise.id})?${
            groups.find((group) => groupKey(group) === pending.key)?.matchedBy ===
            'unique'
              ? ' Esta acción no se puede deshacer.'
              : ' El registro de referencia del grupo se conservará.'
          }`}
          confirmLabel="Eliminar"
          confirmTone="danger"
          errorMessage={actionError}
          onConfirm={() => void confirmDelete()}
          onCancel={cancelDelete}
        />
      )}
    </div>
  )
}

export default DuplicateExercisesSection
