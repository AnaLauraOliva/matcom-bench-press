import type { IUserActor } from "../../entities/users/user-actor.js";

// Alcance de lo que un actor puede ver sobre entrenadores y clientes:
// - all: ADMIN, todo.
// - programs: TRAINER / HEAD_TRAINER, solo lo relacionado con los programas a los que tienen acceso
//   (TRAINER: los que puede generar; HEAD_TRAINER: los que puede generar o validar).
// - none: CLIENT, sin acceso a estos listados.
export type MemberAccessScope =
    | { kind: "all" }
    | { kind: "programs"; idTrainer: number; includeValidation: boolean }
    | { kind: "none" };

export function memberScopeFor(actor: IUserActor): MemberAccessScope {
    switch (actor.role) {
        case "ADMIN":
            return { kind: "all" };
        case "TRAINER":
            return { kind: "programs", idTrainer: actor.idUser, includeValidation: false };
        case "HEAD_TRAINER":
            return { kind: "programs", idTrainer: actor.idUser, includeValidation: true };
        default:
            return { kind: "none" };
    }
}
