import { ApplicationError } from './application-errors.js';

export class ExerciseForbiddenError extends ApplicationError {
  readonly code = 'EXERCISE_FORBIDDEN';
  constructor() {
    super('No tienes permisos para realizar esta acción sobre los ejercicios.');
  }
}

export class ExerciseNotFoundError extends ApplicationError {
  readonly code = 'EXERCISE_NOT_FOUND';
  constructor(exerciseId: number) {
    super(`No existe el ejercicio con id ${exerciseId}.`);
  }
}

export class MuscleGroupNotFoundError extends ApplicationError {
  readonly code = 'MUSCLE_GROUP_NOT_FOUND';
  constructor(missingIds: readonly number[]) {
    super(`No existen los grupos musculares con id: ${missingIds.join(', ')}.`);
  }
}

export class ExerciseAlreadyExistsError extends ApplicationError {
  readonly code = 'EXERCISE_ALREADY_EXISTS';
  constructor(name?: string) {
    super(
      name === undefined
        ? 'Ya existe un ejercicio con el mismo nombre o la misma descripción.'
        : `Ya existe un ejercicio con el nombre "${name}".`,
    );
  }
}

export class ExerciseInUseError extends ApplicationError {
  readonly code = 'EXERCISE_IN_USE';
  constructor(exerciseId: number) {
    super(`El ejercicio con id ${exerciseId} forma parte de alguna rutina y no se puede eliminar.`);
  }
}

export class InvalidExerciseDataError extends ApplicationError {
  readonly code = 'INVALID_EXERCISE_DATA';
  constructor(problems: readonly string[]) {
    super(problems.join(' '));
  }
}
