import { ApplicationError } from '../shared/application-errors.js';

export class ExerciseForbiddenError extends ApplicationError {
  readonly code = 'EXERCISE_FORBIDDEN';
  constructor() {
    super('No tienes permisos para realizar esta acción sobre los ejercicios.');
  }
}

export class ExerciseNotFoundError extends ApplicationError {
  readonly code = 'EXERCISE_NOT_FOUND';
  constructor() {
    super('No existe el ejercicio solicitado.');
  }
}

export class MuscleGroupNotFoundError extends ApplicationError {
  readonly code = 'MUSCLE_GROUP_NOT_FOUND';
  constructor() {
    super('Uno o más grupos musculares no existen.');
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
  constructor() {
    super('El ejercicio forma parte de alguna rutina y no se puede eliminar.');
  }
}

export class InvalidExerciseDataError extends ApplicationError {
  readonly code = 'INVALID_EXERCISE_DATA';
  constructor(problems: readonly string[]) {
    super(problems.join(' '));
  }
}
