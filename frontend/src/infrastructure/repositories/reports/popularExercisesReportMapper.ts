import type { IntensityLevel, MuscleGroup } from '../../../domain/entities/Exercise'
import type {
  PopularExerciseReportItem,
  PopularExercisesIntensitySummary,
  PopularExercisesMuscleGroupSummary,
  PopularExercisesReport,
} from '../../../domain/entities/PopularExercisesReport'
import type { ApiIntensityLevel } from '../shared/httpMappers'

const INTENSITY_FROM_API: Record<ApiIntensityLevel, IntensityLevel> = {
  BAJA: 'Bajo',
  MEDIA: 'Medio',
  ALTA: 'Alto',
}

/** Ejercicio del ranking tal como lo devuelve GET /programs/:id/top-exercises. */
export type ApiPopularExerciseReportItem = {
  rank: number
  exerciseId: number
  name: string
  intensity: ApiIntensityLevel
  muscleGroups: MuscleGroup[]
  routinesCount: number
  usagePercentage: number
}

/** Usos por intensidad devueltos por el endpoint. */
export type ApiPopularExercisesIntensitySummary = {
  intensity: ApiIntensityLevel
  exercises: number
  uses: number
  percentage: number
}

/** Usos por grupo muscular devueltos por el endpoint. */
export type ApiPopularExercisesMuscleGroupSummary = {
  muscleGroupId: number
  name: string
  exercises: number
  uses: number
  percentage: number
}

/** Resumen del reporte devuelto por el endpoint. */
export type ApiPopularExercisesReportSummary = {
  totalFinalRoutines: number
  distinctExercises: number
  totalUses: number
  usageByIntensity: ApiPopularExercisesIntensitySummary[]
  usageByMuscleGroup: ApiPopularExercisesMuscleGroupSummary[]
}

/** Respuesta de GET /programs/:id/top-exercises. */
export type ApiPopularExercisesReport = {
  program: { programId: number; name: string }
  totalFinalRoutines: number
  exercises: ApiPopularExerciseReportItem[]
  summary: ApiPopularExercisesReportSummary
}

/** Convierte la respuesta del API al modelo de dominio del reporte. */
export function mapPopularExercisesReport(
  api: ApiPopularExercisesReport,
): PopularExercisesReport {
  const exercises: PopularExerciseReportItem[] = api.exercises.map((exercise) => ({
    rank: exercise.rank,
    exerciseId: exercise.exerciseId,
    name: exercise.name,
    intensity: INTENSITY_FROM_API[exercise.intensity],
    muscleGroups: exercise.muscleGroups.map((group) => ({ ...group })),
    routinesCount: exercise.routinesCount,
    usagePercentage: exercise.usagePercentage,
  }))

  const usageByIntensity: PopularExercisesIntensitySummary[] =
    api.summary.usageByIntensity.map((entry) => ({
      intensity: INTENSITY_FROM_API[entry.intensity],
      exercises: entry.exercises,
      uses: entry.uses,
      percentage: entry.percentage,
    }))

  const usageByMuscleGroup: PopularExercisesMuscleGroupSummary[] =
    api.summary.usageByMuscleGroup.map((entry) => ({ ...entry }))

  return {
    program: { id: api.program.programId, name: api.program.name },
    totalFinalRoutines: api.totalFinalRoutines,
    exercises,
    summary: {
      totalFinalRoutines: api.summary.totalFinalRoutines,
      distinctExercises: api.summary.distinctExercises,
      totalUses: api.summary.totalUses,
      usageByIntensity,
      usageByMuscleGroup,
    },
  }
}
