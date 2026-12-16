import type { IntensityLevel } from '../../../domain/entities/Exercise'
import type { PopularExercisesReportRepository } from '../../../application/ports/PopularExercisesReportRepository'
import type {
  PopularExerciseReportItem,
  PopularExercisesReport,
  PopularExercisesReportPdf,
  PopularExercisesReportQuery,
  PopularExercisesReportSortField,
  PopularExercisesReportSummary,
} from '../../../domain/entities/PopularExercisesReport'

const PROGRAM_NAMES: Record<number, string> = {
  1: 'Hipertrofia inicial',
  2: 'Resistencia general',
  3: 'Movilidad y Bienestar',
  4: 'Preparación deportiva',
}

const DEMO_EXERCISES: PopularExerciseReportItem[] = [
  {
    rank: 1,
    exerciseId: 5,
    name: 'Press de banca',
    intensity: 'Alto',
    muscleGroups: [
      { id: 1, name: 'Pectorales' },
      { id: 3, name: 'Tríceps' },
    ],
    routinesCount: 4,
    usagePercentage: 100,
  },
  {
    rank: 2,
    exerciseId: 8,
    name: 'Remo con barra',
    intensity: 'Medio',
    muscleGroups: [
      { id: 2, name: 'Espalda' },
      { id: 1, name: 'Pectorales' },
    ],
    routinesCount: 3,
    usagePercentage: 75,
  },
  {
    rank: 3,
    exerciseId: 12,
    name: 'Sentadilla',
    intensity: 'Alto',
    muscleGroups: [{ id: 4, name: 'Piernas' }],
    routinesCount: 2,
    usagePercentage: 50,
  },
  {
    rank: 4,
    exerciseId: 21,
    name: 'Estiramiento de hombros',
    intensity: 'Bajo',
    muscleGroups: [{ id: 5, name: 'Hombros' }],
    routinesCount: 1,
    usagePercentage: 25,
  },
]

const SORT_STRATEGIES: Record<
  PopularExercisesReportSortField,
  (a: PopularExerciseReportItem, b: PopularExerciseReportItem) => number
> = {
  name: (a, b) => a.name.localeCompare(b.name, 'es'),
  intensity: (a, b) => a.intensity.localeCompare(b.intensity, 'es'),
  routinesCount: (a, b) => a.routinesCount - b.routinesCount,
  usagePercentage: (a, b) => a.usagePercentage - b.usagePercentage,
}

function percent(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 1000) / 10 : 0
}

function buildSummary(
  exercises: readonly PopularExerciseReportItem[],
): PopularExercisesReportSummary {
  const totalFinalRoutines = 4
  const totalUses = exercises.reduce(
    (sum, exercise) => sum + exercise.routinesCount,
    0,
  )
  const intensities: IntensityLevel[] = ['Bajo', 'Medio', 'Alto']
  const usageByIntensity = intensities.map((intensity) => {
    const matching = exercises.filter((exercise) => exercise.intensity === intensity)
    const uses = matching.reduce((sum, exercise) => sum + exercise.routinesCount, 0)
    return {
      intensity,
      exercises: matching.length,
      uses,
      percentage: percent(uses, totalUses),
    }
  })

  const groups = new Map<number, { name: string; exercises: Set<number>; uses: number }>()
  for (const exercise of exercises) {
    for (const group of exercise.muscleGroups) {
      const entry = groups.get(group.id) ?? {
        name: group.name,
        exercises: new Set<number>(),
        uses: 0,
      }
      entry.exercises.add(exercise.exerciseId)
      entry.uses += exercise.routinesCount
      groups.set(group.id, entry)
    }
  }
  const groupUsesTotal = [...groups.values()].reduce(
    (sum, entry) => sum + entry.uses,
    0,
  )
  const usageByMuscleGroup = [...groups.entries()]
    .map(([muscleGroupId, entry]) => ({
      muscleGroupId,
      name: entry.name,
      exercises: entry.exercises.size,
      uses: entry.uses,
      percentage: percent(entry.uses, groupUsesTotal),
    }))
    .sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name, 'es'))

  return {
    totalFinalRoutines,
    distinctExercises: exercises.length,
    totalUses,
    usageByIntensity,
    usageByMuscleGroup,
  }
}

/** Datos de demostración del reporte de ejercicios populares, sin backend. */
export class MockPopularExercisesReportRepository
  implements PopularExercisesReportRepository
{
  async getReport(
    query: PopularExercisesReportQuery,
  ): Promise<PopularExercisesReport> {
    const source = DEMO_EXERCISES.map((exercise) => ({
      ...exercise,
      muscleGroups: exercise.muscleGroups.map((group) => ({ ...group })),
    }))
    const sortBy = query.sortBy ?? 'routinesCount'
    const sortOrder = query.sortOrder ?? 'desc'
    const factor = sortOrder === 'asc' ? 1 : -1
    const sorted = [...source].sort(
      (a, b) => SORT_STRATEGIES[sortBy](a, b) * factor,
    )
    const exercises = sorted.slice(0, query.limit ?? 10).map((exercise, index) => ({
      ...exercise,
      rank: index + 1,
    }))

    return {
      program: {
        id: query.programId,
        name: PROGRAM_NAMES[query.programId] ?? 'Programa de demostración',
      },
      totalFinalRoutines: 4,
      exercises,
      summary: buildSummary(source),
    }
  }

  async exportPdf(
    _query: PopularExercisesReportQuery,
  ): Promise<PopularExercisesReportPdf> {
    void _query
    throw new Error('La exportación a PDF no está disponible en modo demostración.')
  }
}
