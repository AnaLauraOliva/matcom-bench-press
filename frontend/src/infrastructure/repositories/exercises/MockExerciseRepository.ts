import type { ExerciseRepository } from '../../../application/ports/ExerciseRepository'
import type {
  CreateExerciseInput,
  Exercise,
  MuscleGroup,
} from '../../../domain/entities/Exercise'

const muscleGroups: MuscleGroup[] = [
  { id: 1, name: 'Pecho' },
  { id: 2, name: 'Espalda' },
  { id: 3, name: 'Hombros' },
  { id: 4, name: 'Bíceps' },
  { id: 5, name: 'Tríceps' },
  { id: 6, name: 'Abdomen' },
  { id: 7, name: 'Cuádriceps' },
  { id: 8, name: 'Isquiotibiales' },
  { id: 9, name: 'Glúteos' },
  { id: 10, name: 'Pantorrillas' },
]

/** Repositorio en memoria para probar el flujo sin disponer del backend. */
export class MockExerciseRepository implements ExerciseRepository {
  private exercises: Exercise[] = [
    { id: 1, name: 'Sentadilla', description: 'Ejercicio de fuerza que consiste en flexionar las rodillas y las caderas para descender el cuerpo y volver a la posición inicial.' ,types: ['Fuerza'], intensity: 'Bajo', muscleGroups: [muscleGroups[6], muscleGroups[8]] },
    { id: 2, name: 'Flexiones', description: 'Ejercicio de fuerza que trabaja principalmente el pecho, los hombros y los tríceps utilizando el peso corporal.' ,types: ['Fuerza'], intensity: 'Medio', muscleGroups: [muscleGroups[0], muscleGroups[4], muscleGroups[2]] },
    { id: 3, name: 'Plancha', description: "Ejercicio isométrico que fortalece el abdomen y mejora la estabilidad del core.", types: ['Fuerza'], intensity: 'Bajo', muscleGroups: [muscleGroups[5]] },
    { id: 4, name: 'Caminata rápida', description: "Actividad cardiovascular que mejora la resistencia física y favorece la salud del corazón.", types: ['Cardio'], intensity: 'Alto', muscleGroups: [muscleGroups[6], muscleGroups[7], muscleGroups[8]] },
    { id: 5, name: 'Estiramiento de isquiotibiales', description: "Ejercicio de flexibilidad que ayuda a elongar los músculos posteriores del muslo y mejorar la movilidad.", types: ['Flexibilidad'], intensity: 'Bajo', muscleGroups: [muscleGroups[7]] },
    { id: 6, name: 'Sentadilla con mancuerna', description: 'Ejercicio de fuerza que flexiona las rodillas y las caderas utilizando una mancuerna para mayor resistencia.', types: ['Fuerza'], intensity: 'Medio', muscleGroups: [muscleGroups[6], muscleGroups[8]] },
    { id: 7, name: 'Dominadas', description: 'Ejercicio de fuerza que fortalece la espalda y los bíceps con el cuerpo y tirando del bar hasta la altura de los hombros.', types: ['Fuerza'], intensity: 'Alto', muscleGroups: [muscleGroups[1], muscleGroups[3]] },
    { id: 8, name: ' Sentadilla ', description: 'Registro repetido por nombre del ejercicio de sentadilla.', types: ['Fuerza'], intensity: 'Bajo', muscleGroups: [muscleGroups[6], muscleGroups[8]] },
    { id: 9, name: 'Flexiones (duplicado)', description: 'Ejercicio de fuerza que trabaja principalmente el pecho, los hombros y los tríceps utilizando el peso corporal.', types: ['Fuerza'], intensity: 'Medio', muscleGroups: [muscleGroups[0], muscleGroups[4], muscleGroups[2]] },
  ]

  async getAll(): Promise<Exercise[]> {
    return this.exercises.map((exercise) => ({
      ...exercise,
      types: [...exercise.types],
      muscleGroups: [...exercise.muscleGroups],
    }))
  }

  async getMuscleGroups(): Promise<MuscleGroup[]> {
    return muscleGroups.map((group) => ({ ...group }))
  }

  async create(input: CreateExerciseInput): Promise<Exercise> {
    const selectedGroups = muscleGroups.filter((group) =>
      input.muscleGroupIds.includes(group.id),
    )

    if (selectedGroups.length !== input.muscleGroupIds.length) {
      throw new Error('Uno o varios grupos musculares seleccionados no existen.')
    }

    const exercise: Exercise = {
      id: Math.max(0, ...this.exercises.map((item) => item.id)) + 1,
      name: input.name.trim(),
      description: input.description.trim(),
      types: [...input.types],
      intensity: input.intensity,
      muscleGroups: selectedGroups,
    }

    this.exercises = [...this.exercises, exercise]
    return { ...exercise, types: [...exercise.types], muscleGroups: [...exercise.muscleGroups] }
  }

  async delete(exerciseId: number): Promise<void> {
    if (!this.exercises.some((exercise) => exercise.id === exerciseId)) {
      throw new Error('El ejercicio ya no existe.')
    }
    this.exercises = this.exercises.filter(
      (exercise) => exercise.id !== exerciseId,
    )
  }
}
