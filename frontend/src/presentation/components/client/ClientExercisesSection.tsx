import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, BookOpen } from 'lucide-react'

import {
  INTENSITY_LEVELS,
  type Exercise,
  type ExerciseType,
  type IntensityLevel,
  type MuscleGroup,
} from '../../../domain/entities/Exercise'
import CustomSelect from '../common/CustomSelect'
import DescriptionDialog from '../common/DescriptionDialog'
import ExportPdfButton from '../common/ExportPdfButton'
import ScrollArea from '../common/ScrollArea'
import SearchField from '../common/SearchField'
import SectionCard from '../common/SectionCard'

type ExerciseSortColumn = 'name' | 'intensity' | 'types'
type SortDirection = 'asc' | 'desc'

const INTENSITY_RANK: Record<IntensityLevel, number> = {
  Bajo: 1,
  Medio: 2,
  Alto: 3,
}

const INTENSITY_BADGES: Record<IntensityLevel, string> = {
  Bajo: 'bg-[#edf7f5] text-[#08796f]',
  Medio: 'bg-amber-50 text-amber-700',
  Alto: 'bg-rose-50 text-rose-700',
}

/** Estrategias de ordenamiento por columna para el catálogo de ejercicios (Strategy). */
const EXERCISE_SORT_STRATEGIES: Record<
  ExerciseSortColumn,
  (a: Exercise, b: Exercise) => number
> = {
  name: (a, b) => a.name.localeCompare(b.name),
  intensity: (a, b) =>
    INTENSITY_RANK[a.intensity] - INTENSITY_RANK[b.intensity],
  types: (a, b) => a.types.join(', ').localeCompare(b.types.join(', ')),
}

type ClientExercisesSectionProps = {
  exercises: Exercise[]
  muscleGroups: MuscleGroup[]
}

/**
 * Vista de solo lectura del banco de ejercicios para el cliente (RF-06).
 * Permite buscar, filtrar por tipo, intensidad y grupo muscular, ordenar
 * columnas, leer la descripción completa y exportar a PDF.
 */
function ClientExercisesSection({
  exercises,
  muscleGroups,
}: ClientExercisesSectionProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState<'' | ExerciseType>('')
  const [intensityFilter, setIntensityFilter] = useState<'' | IntensityLevel>('')
  const [groupFilter, setGroupFilter] = useState('')
  const [sortColumn, setSortColumn] = useState<ExerciseSortColumn>('name')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(
    null,
  )

  const visibleExercises = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase()
    const parsedGroupId = groupFilter ? Number(groupFilter) : undefined

    const filtered = exercises.filter((exercise) => {
      if (typeFilter && !exercise.types.includes(typeFilter)) return false
      if (intensityFilter && exercise.intensity !== intensityFilter) {
        return false
      }
      if (
        parsedGroupId !== undefined &&
        !exercise.muscleGroups.some((group) => group.id === parsedGroupId)
      ) {
        return false
      }
      if (!normalizedSearch) return true

      return `${exercise.name} ${exercise.description} ${exercise.muscleGroups.map((g) => g.name).join(' ')} ${exercise.types.join(' ')}`
        .toLocaleLowerCase()
        .includes(normalizedSearch)
    })

    const comparator = EXERCISE_SORT_STRATEGIES[sortColumn]
    const factor = sortDirection === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => comparator(a, b) * factor)
  }, [
    exercises,
    groupFilter,
    intensityFilter,
    searchTerm,
    sortColumn,
    sortDirection,
    typeFilter,
  ])

  const handleSort = (column: ExerciseSortColumn) => {
    if (sortColumn === column) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortColumn(column)
      setSortDirection('asc')
    }
  }

  const renderSortIcon = (column: ExerciseSortColumn) => {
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
    <SectionCard>
      <div className="mb-4 hidden border-b border-[#dce8e7] pb-3 print:block">
        <h2 className="text-lg font-extrabold text-[#004c4c]">
          MatCom Bench Press · Banco de ejercicios
        </h2>
        <p className="mt-1 text-xs text-[#52716d]">
          {visibleExercises.length} ejercicios mostrados
        </p>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-[#214c48]">
            Catálogo de ejercicios disponibles
          </h2>
          <p className="mt-1 text-xs text-[#91a29f]">
            {visibleExercises.length}{' '}
            {visibleExercises.length === 1
              ? 'ejercicio encontrado'
              : 'ejercicios encontrados'}
          </p>
        </div>

        <ExportPdfButton documentTitle="MatCom-Banco-Ejercicios" />
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4 print:hidden">
        <div className="sm:col-span-2 xl:col-span-1">
          <SearchField
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar ejercicio o músculo"
            ariaLabel="Buscar en el banco de ejercicios"
          />
        </div>

        <CustomSelect
          value={typeFilter}
          placeholder="Todos los tipos"
          ariaLabel="Filtrar por tipo de ejercicio"
          options={[
            { value: '', label: 'Todos los tipos' },
            { value: 'Fuerza', label: 'Fuerza' },
            { value: 'Cardio', label: 'Cardio' },
            { value: 'Flexibilidad', label: 'Flexibilidad' },
          ]}
          onChange={(value) => setTypeFilter(value as '' | ExerciseType)}
        />

        <CustomSelect
          value={intensityFilter}
          placeholder="Todas las intensidades"
          ariaLabel="Filtrar por intensidad"
          options={[
            { value: '', label: 'Todas las intensidades' },
            ...INTENSITY_LEVELS.map((level) => ({
              value: level,
              label: level,
            })),
          ]}
          onChange={(value) =>
            setIntensityFilter(value as '' | IntensityLevel)
          }
        />

        <CustomSelect
          value={groupFilter}
          placeholder="Todos los grupos musculares"
          ariaLabel="Filtrar por grupo muscular"
          options={[
            { value: '', label: 'Todos los grupos musculares' },
            ...muscleGroups.map((group) => ({
              value: String(group.id),
              label: group.name,
            })),
          ]}
          onChange={setGroupFilter}
        />
      </div>

      {visibleExercises.length === 0 ? (
        <p className="py-12 text-center text-sm text-[#91a29f]">
          No hay ejercicios que coincidan con los filtros seleccionados.
        </p>
      ) : (
        <ScrollArea className="overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-160 text-left text-sm print:min-w-0">
            <thead>
              <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                <th className="px-3 py-3 font-bold">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                  >
                    <span>Ejercicio</span>
                    {renderSortIcon('name')}
                  </button>
                </th>
                <th className="px-3 py-3 font-bold print:hidden">Ejecución</th>
                <th className="px-3 py-3 font-bold">
                  <button
                    type="button"
                    onClick={() => handleSort('intensity')}
                    className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                  >
                    <span>Intensidad</span>
                    {renderSortIcon('intensity')}
                  </button>
                </th>
                <th className="px-3 py-3 font-bold">Grupos musculares</th>
                <th className="px-3 py-3 font-bold">
                  <button
                    type="button"
                    onClick={() => handleSort('types')}
                    className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                  >
                    <span>Tipos</span>
                    {renderSortIcon('types')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleExercises.map((exercise) => (
                <tr
                  key={exercise.id}
                  className="border-b border-[#f0f4f3] last:border-0"
                >
                  <td className="px-3 py-4 font-semibold text-[#315652]">
                    {exercise.name}
                  </td>
                  <td className="px-3 py-4 print:hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedExercise(exercise)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                    >
                      <BookOpen size={15} />
                      Leer descripción
                    </button>
                  </td>
                  <td className="px-3 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        INTENSITY_BADGES[exercise.intensity]
                      }`}
                    >
                      {exercise.intensity}
                    </span>
                  </td>
                  <td className="px-3 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {exercise.muscleGroups.map((group) => (
                        <span
                          key={group.id}
                          className="rounded-full bg-[#edf7f5] px-2.5 py-1 text-xs text-[#39716b]"
                        >
                          {group.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-4 text-[#718783]">
                    {exercise.types.join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      )}

      {selectedExercise && (
        <DescriptionDialog
          title={selectedExercise.name}
          subtitle="Descripción del ejercicio"
          description={selectedExercise.description}
          onClose={() => setSelectedExercise(null)}
        />
      )}
    </SectionCard>
  )
}

export default ClientExercisesSection