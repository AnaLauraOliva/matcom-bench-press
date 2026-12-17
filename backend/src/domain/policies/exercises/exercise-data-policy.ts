import {
  EXERCISE_DESCRIPTION_MAX_LENGTH,
  EXERCISE_INTENSITIES,
  EXERCISE_NAME_MAX_LENGTH,
  EXERCISE_NAME_MIN_LENGTH,
  EXERCISE_TYPES,
  type ExerciseData,
} from '../../entities/exercises/exercise.js';

// Reglas de validez de los datos de un ejercicio. 
export class ExerciseDataPolicy {
  // Deja los datos en su forma canónica: sin espacios sobrantes y sin repetidos.
  normalize(data: ExerciseData): ExerciseData {
    return {
      name: data.name.trim().replace(/\s+/g, ' '),
      description: data.description.trim(),
      intensity: data.intensity,
      types: [...new Set(data.types)],
      muscleGroupIds: [...new Set(data.muscleGroupIds)],
    };
  }

  validate(data: ExerciseData): string[] {
    const problems: string[] = [];

    if (data.name.length < EXERCISE_NAME_MIN_LENGTH || data.name.length > EXERCISE_NAME_MAX_LENGTH) {
      problems.push(
        `El nombre debe tener entre ${EXERCISE_NAME_MIN_LENGTH} y ${EXERCISE_NAME_MAX_LENGTH} caracteres.`,
      );
    }
    if (data.description.length === 0 || data.description.length > EXERCISE_DESCRIPTION_MAX_LENGTH) {
      problems.push(`La descripción debe tener entre 1 y ${EXERCISE_DESCRIPTION_MAX_LENGTH} caracteres.`);
    }
    if (!(EXERCISE_INTENSITIES as readonly string[]).includes(data.intensity)) {
      problems.push('La intensidad no es válida.');
    }
    if (data.types.length === 0) {
      problems.push('El ejercicio debe tener al menos un tipo.');
    } else if (data.types.some((type) => !(EXERCISE_TYPES as readonly string[]).includes(type))) {
      problems.push('Algún tipo de ejercicio no es válido.');
    }
    if (data.muscleGroupIds.length === 0) {
      problems.push('El ejercicio debe tener al menos un grupo muscular.');
    }
    return problems;
  }
}
