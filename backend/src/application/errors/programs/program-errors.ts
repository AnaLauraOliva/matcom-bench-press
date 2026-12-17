import { ApplicationError } from "../shared/application-errors.js";

export class ProgramNameAlreadyExistsError extends ApplicationError {
    readonly code = "PROGRAM_NAME_ALREADY_EXISTS";
    constructor(name: string) {
        super(`Ya existe un programa de entrenamiento con el nombre "${name}"`);
    }
}

export class MuscleGroupNotFoundError extends ApplicationError {
    readonly code = "MUSCLE_GROUP_NOT_FOUND";
    constructor() {
        super("Uno o más grupos musculares no existen.");
    }
}

export class TrainerNotFoundError extends ApplicationError {
    readonly code = "TRAINER_NOT_FOUND";
    constructor() {
        super("No existe el entrenador solicitado.");
    }
}

export class ClientNotFoundError extends ApplicationError {
    readonly code = "CLIENT_NOT_FOUND";
    constructor() {
        super("No existe el cliente solicitado.");
    }
}

export class InvalidProgramPermissionError extends ApplicationError {
    readonly code = "INVALID_PROGRAM_PERMISION";
    constructor(message: string) {
        super(message);
    }
}

export class InactiveProgramError extends ApplicationError {
    readonly code = "PROGRAM_INACTIVE";
    constructor() {
        super("El programa está inactivo.");
    }
}
