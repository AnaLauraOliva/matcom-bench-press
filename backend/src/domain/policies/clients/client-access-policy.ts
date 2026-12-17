import type { Role } from "../../entities/users/role.js";
import type { IUserActor } from "../../entities/users/user-actor.js";
import { memberScopeFor, type MemberAccessScope } from "../shared/member-access-scope.js";

// Quién puede consultar y gestionar a los clientes y sus inscripciones
export class ClientAccessPolicy {
    canList(role: Role): boolean {
        return role === "ADMIN" || role === "TRAINER" || role === "HEAD_TRAINER";
    }
    scopeFor(actor: IUserActor): MemberAccessScope {
        return memberScopeFor(actor);
    }
    // Las inscripciones de un cliente las ve el ADMIN, los entrenadores (solo las de sus programas)
    // y el propio cliente
    canViewEnrollments(actor: IUserActor, clientId: number): boolean {
        if (actor.role === "CLIENT") return actor.idUser === clientId;
        return true;
    }
    // Alcance sobre las inscripciones: el cliente ve todas las suyas; el entrenador, las de sus programas
    enrollmentScopeFor(actor: IUserActor): MemberAccessScope {
        return actor.role === "CLIENT" ? { kind: "all" } : memberScopeFor(actor);
    }
    canManageEnrollments(role: Role): boolean {
        return role === "ADMIN";
    }
    // Un cliente puede solicitar la baja o la reasignación de su propia inscripción.
    canRequestEnrollmentChange(actor: IUserActor, clientId: number): boolean {
        return actor.role === "CLIENT" && actor.idUser === clientId;
    }
    canSeeContact(role: Role): boolean {
        return role === "ADMIN";
    }
}
