//Algunos errores personalizados
import type { Role } from "../../domain/entities/role.js";
export abstract class ApplicationError extends Error {
    abstract readonly code: string;

    constructor(message: string) {
        super(message);
        this.name = new.target.name;
    }
}

export class InvalidCredentialsError extends ApplicationError {
    readonly code = "INVALID_CREDENTIALS";
    constructor() {
        super("Las credenciales ingresadas son inválidas. Intente otra vez.");
    }
}

export class InactiveUserError extends ApplicationError {
    readonly code = "INACTIVE_USER";
    constructor() {
        super("La cuenta solicitada no está activa");
    }
}

export class InvalidTokenError extends ApplicationError {
    readonly code = "INVALID_TOKEN";
    constructor() {
        super("El token proporcionado no es válido o ha expirado.");
    }
}

export class RegistrationNotAllowedError extends ApplicationError {
    readonly code = "REGISTRATION_NOT_ALLOWED";
    constructor(actorRole: Role | null, objective: Role) {
        super(
            actorRole === null
                ? "Sin iniciar sesión solo es posible registrarse como cliente."
                : `Un ${actorRole} no tiene permisos para registrar usuarios con rol ${objective}.`,
        );
    }
}

export class EmailAlreadyExistsError extends ApplicationError {
    readonly code = "EMAIL_ALREADY_EXISTS";
    constructor() {
        super("Ya existe un usuario registrado con ese email.");
    }
}

export class PhoneAlreadyExistsError extends ApplicationError {
    readonly code = "PHONE_ALREADY_EXISTS";
    constructor() {
        super("Ya existe un usuario registrado con ese número telefónico.");
    }
}

export class UserNotFoundError extends ApplicationError {
    readonly code = "USER_NOT_FOUND";

    constructor(id: number) {
        super(`No existe el usuario con id ${id}`);
    }
}

export class UserAccessDeniedError extends ApplicationError {
    readonly code = "USER_ACCESS_DENIED";

    constructor(actorRole: Role, targetRole: Role) {
        super(
            `Un ${actorRole} no tiene permiso sobre un usuario con rol ${targetRole}`,
        );
    }
}

// Contraste con InactiveUserError: este indica que el usuario no solo fue
// desactivado, sino eliminado (borrado suave).
export class UserDeletedError extends ApplicationError {
    readonly code = "USER_DELETED";

    constructor() {
        super("El usuario solicitado fue eliminado.");
    }
}

// Regla "siempre debe existir al menos un administrador activo en la base de datos".
export class LastAdminError extends ApplicationError {
    readonly code = "LAST_ADMIN";

    constructor() {
        super(
            "No se puede realizar la operación porque debe existir al menos un administrador activo.",
        );
    }
}

export class RoutineNotFoundError extends ApplicationError {
    readonly code = "ROUTINE_NOT_FOUND";

    constructor(idRoutine: number) {
        super(`No existe la rutina con el id ${idRoutine}.`);
    }
}

export class RoutineAccessDeniedError extends ApplicationError {
    readonly code = "ROUTINE_ACCESS_DENIED";
    constructor(routineId: number) {
        super(
            `El usuario no tiene permiso para consultar la rutina ${routineId}.`,
        );
    }
}

export class RoutineStructureNotFoundError extends ApplicationError {
    readonly code = "ROUTINE_STRUCTURE_NOT_FOUND";

    constructor(routineId: number) {
        super(
            `La rutina con id ${routineId} no tiene estructura registrada y no puede aprobarse.`,
        );
    }
}
// Una rutina siempre debe tener su estructura en MongoDB para poder aprobarse.

export class ProgramNotFoundError extends ApplicationError {
    readonly code = "PROGRAM_NOT_FOUND";
    constructor(programId: number) {
        super(`No existe el programa con id ${programId}.`);
    }
}

export class ProgramAccessDeniedError extends ApplicationError {
    readonly code = "PROGRAM_ACCESS_DENIED";
    constructor(programId: number);
    constructor();
    constructor(programId?: number) {
        super(
            programId === undefined
                ? "El usuario no tiene permiso para consultar programas."
                : `El usuario no tiene permiso para consultar el programa ${programId}.`,
        );
    }
}

export class ValidationAccessDeniedError extends ApplicationError {
    readonly code = "VALIDATION_ACCESS_DENIED";
    constructor(
        message = "No tienes permiso para realizar esta acción de validación.",
    ) {
        super(message);
    }
}

export class RoutineAlreadyAcceptedError extends ApplicationError {
    readonly code = "ROUTINE_ALREADY_ACCEPTED";
    constructor(idRoutine: number) {
        super(`La rutina ${idRoutine} ya fue aceptada.`);
    }
}

export class RoutineAlreadyRejectedError extends ApplicationError {
    readonly code = "ROUTINE_ALREADY_REJECTED";
    constructor(idRoutine: number) {
        super(`La rutina ${idRoutine} ya fue rechazada.`);
    }
}

export class RoutineAlreadyValidatedError extends ApplicationError {
    readonly code = "ROUTINE_ALREADY_VALIDATED";
    constructor(idRoutine: number) {
        super(`La rutina ${idRoutine} ya tiene una validación registrada.`);
    }
}

export class InvalidDataError extends ApplicationError {
    readonly code = "INVALID_DATA";
    constructor() {
        super("Los filtros o parámetros proporcionados no son válidos.");
    }
}

export class RoutineGenerationForbiddenError extends ApplicationError {
    readonly code = "ROUTINE_GENERATION_FORBIDDEN";
    constructor(message = "No tienes permisos para generar rutinas en alguno de los programas seleccionados.") {
        super(message);
    }
}

export class InvalidRoutineDataError extends ApplicationError {
    readonly code = "INVALID_ROUTINE_DATA";
    constructor(problems: readonly string[]) {
        super(problems.join(" "));
    }
}

export class InsufficientExercisesError extends ApplicationError {
    readonly code = "INSUFFICIENT_EXERCISES";
    constructor(available: number, requested: number) {
        super(
            `No hay suficientes ejercicios disponibles para generar la rutina: se pidieron ${requested} y solo hay ${available}.`,
        );
    }
}

// Los ejercicios elegidos a mano no cubren al menos el 70% de los grupos
// musculares del programa (y la petición no envió force=true).
export class InsufficientMuscleCoverageError extends ApplicationError {
    readonly code = "INSUFFICIENT_MUSCLE_COVERAGE";
    constructor(
        programName: string,
        covered: number,
        total: number,
        required: number,
    ) {
        super(
            `Los ejercicios cubren ${covered} de ${total} grupos musculares del programa "${programName}". ` +
                `Se requiere al menos el 70% (${required} grupos). ` +
                `Envía force=true para guardar la rutina de todos modos.`,
        );
    }
}

export class InvalidUserDataError extends ApplicationError {
    readonly code = "INVALID_USER_DATA";
    constructor(problems: readonly string[]) {
        super(problems.join(" "));
    }
}

export class LocationAccessDeniedError extends ApplicationError {
    readonly code = "LOCATION_ACCESS_DENIED";
    constructor(actorRole: Role) {
        super(`Un ${actorRole} no tiene permiso para realizar esa operación sobre sedes`);
    }
}

export class LocationAlreadyExistsError extends ApplicationError {
    readonly code = "LOCATION_ALREADY_EXISTS";
    constructor() {
        super("Una sede con el mismo nombre ya fue registrada.");
    }
}

export class LocationInUseError extends ApplicationError {
    readonly code = "LOCATION_IN_USE";
    constructor(locationId: number){
        super(`La sede con id ${locationId} tiene clientes aún, resuelve los conflictos y vuelve a intentar.`)
    }
}

// La sede referenciada por los datos de un usuario no existe.
export class InvalidLocationError extends ApplicationError {
    readonly code = "INVALID_LOCATION";
    constructor(idLocation: number) {
        super(`La sede con el ID ${idLocation} no fue encontrada.`);
    }
}

// La sede solicitada en una operación de administración no existe.
export class LocationNotFoundError extends ApplicationError {
    readonly code = "LOCATION_NOT_FOUND";
    constructor(idLocation: number) {
        super(`La sede con el ID ${idLocation} no fue encontrada.`);
    }
}
