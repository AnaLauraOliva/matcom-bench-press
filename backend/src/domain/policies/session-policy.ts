import type { AssignmentState } from "../entities/assignment-state.js";
import type { Role } from "../entities/role.js";
import {
    MAX_SESSION_DURATION_MINUTES,
    MAX_SESSION_EXERCISE_NOTES_LENGTH,
    MIN_SESSION_DURATION_MINUTES,
} from "../entities/training-session.js";
import type { IUserActor } from "../entities/user-actor.js";

/** Datos necesarios para decidir si un actor puede consultar una sesión. */
export interface ISessionAccessTarget {
    readonly clientId: number;
    readonly hasGenerationPermission: boolean;
    readonly hasValidationPermission: boolean;
}

/** Alcance de consulta de sesiones según el rol del actor autenticado. */
export type SessionAccessScope =
    | { readonly kind: "all" }
    | { readonly kind: "client"; readonly idClient: number }
    | {
          readonly kind: "programs";
          readonly idTrainer: number;
          readonly includeValidation: boolean;
      };

/** Entrada por ejercicio al registrar una sesión. */
export interface ISessionExerciseInput {
    readonly exerciseId: number;
    readonly completed: boolean;
    readonly notes?: string | null;
}

/** Entrada para validar reglas de consistencia al registrar una sesión. */
export interface ISessionConsistencyInput {
    readonly date: Date;
    readonly today: Date;
    readonly durationMinutes: number;
    readonly exercises: readonly ISessionExerciseInput[];
    readonly routineExerciseIds: readonly number[];
}

function findDuplicateIds(ids: readonly number[]): number[] {
    const seen = new Set<number>();
    const duplicates = new Set<number>();
    for (const id of ids) {
        if (seen.has(id)) duplicates.add(id);
        seen.add(id);
    }
    return [...duplicates];
}

/** Reglas de negocio para registro, consulta y consistencia de sesiones de entrenamiento. */
export class SessionPolicy {
    canCreate(role: Role): boolean {
        return role === "CLIENT";
    }

    canList(role: Role): boolean {
        return (
            role === "ADMIN" ||
            role === "CLIENT" ||
            role === "TRAINER" ||
            role === "HEAD_TRAINER"
        );
    }

    canFilterByClient(actor: IUserActor, clientId?: number): boolean {
        if (actor.role === "CLIENT" && clientId !== undefined) {
            return clientId === actor.idUser;
        }
        return true;
    }

    scopeFor(actor: IUserActor): SessionAccessScope {
        switch (actor.role) {
            case "ADMIN":
                return { kind: "all" };
            case "CLIENT":
                return { kind: "client", idClient: actor.idUser };
            case "TRAINER":
                return {
                    kind: "programs",
                    idTrainer: actor.idUser,
                    includeValidation: false,
                };
            case "HEAD_TRAINER":
                return {
                    kind: "programs",
                    idTrainer: actor.idUser,
                    includeValidation: true,
                };
        }
    }

    canView(actor: IUserActor, target: ISessionAccessTarget): boolean {
        switch (actor.role) {
            case "ADMIN":
                return true;
            case "CLIENT":
                return target.clientId === actor.idUser;
            case "TRAINER":
                return target.hasGenerationPermission;
            case "HEAD_TRAINER":
                return (
                    target.hasGenerationPermission ||
                    target.hasValidationPermission
                );
        }
    }

    isAssignmentActive(state: AssignmentState): boolean {
        return state === "Activo";
    }

    /** Valida coherencia temporal, duración, notas y ejercicios de la sesión. */
    validateConsistency(input: ISessionConsistencyInput): string[] {
        const problems: string[] = [];

        if (Number.isNaN(input.date.getTime())) {
            problems.push("La fecha de ejecución no es válida.");
        } else if (input.date.getTime() > input.today.getTime()) {
            problems.push("La fecha de ejecución de la sesión no puede ser futura.");
        }

        if (
            !Number.isInteger(input.durationMinutes) ||
            input.durationMinutes < MIN_SESSION_DURATION_MINUTES ||
            input.durationMinutes > MAX_SESSION_DURATION_MINUTES
        ) {
            problems.push(
                `La duración debe ser un entero entre ${MIN_SESSION_DURATION_MINUTES} y ${MAX_SESSION_DURATION_MINUTES} minutos.`,
            );
        }

        if (input.exercises.length === 0) {
            problems.push("Debe registrarse al menos un ejercicio ejecutado.");
        }

        const exerciseIds = input.exercises.map((item) => item.exerciseId);
        const duplicateIds = findDuplicateIds(exerciseIds);
        if (duplicateIds.length > 0) {
            problems.push(
                `exercises contiene identificadores de ejercicio repetidos: ${duplicateIds.join(", ")}.`,
            );
        }

        const tooLongNote = input.exercises.find(
            (item) =>
                typeof item.notes === "string" &&
                item.notes.trim().length > MAX_SESSION_EXERCISE_NOTES_LENGTH,
        );
        if (tooLongNote !== undefined) {
            problems.push(
                `Las notas por ejercicio no pueden superar ${MAX_SESSION_EXERCISE_NOTES_LENGTH} caracteres.`,
            );
        }

        if (input.routineExerciseIds.length === 0) {
            problems.push(
                "La rutina no tiene ejercicios configurados para registrar una sesión.",
            );
            return problems;
        }

        const routineSet = new Set(input.routineExerciseIds);
        const foreignExercises = exerciseIds.filter(
            (id) => !routineSet.has(id),
        );
        if (foreignExercises.length > 0) {
            problems.push(
                `Los siguientes ejercicios no pertenecen a la rutina asignada: ${[...new Set(foreignExercises)].join(", ")}.`,
            );
        }

        return problems;
    }
}
