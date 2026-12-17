import type { Role } from "../../entities/users/role.js";
import type { IUserActor } from "../../entities/users/user-actor.js";
import { memberScopeFor, type MemberAccessScope } from "../shared/member-access-scope.js";

// Quién puede consultar a los entrenadores
export class TrainerAccessPolicy {
    canList(role: Role): boolean {
        return role === "ADMIN" || role === "TRAINER" || role === "HEAD_TRAINER";
    }
    scopeFor(actor: IUserActor): MemberAccessScope {
        return memberScopeFor(actor);
    }
    // Los programas de un entrenador los ve el ADMIN o el propio entrenador
    canViewPrograms(actor: IUserActor, trainerId: number): boolean {
        if (actor.role === "ADMIN") return true;
        return (
            (actor.role === "TRAINER" || actor.role === "HEAD_TRAINER") &&
            actor.idUser === trainerId
        );
    }
    // Email y teléfono solo los ve el ADMIN
    canSeeContact(role: Role): boolean {
        return role === "ADMIN";
    }
}
