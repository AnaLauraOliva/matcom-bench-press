import type { Role } from "../../entities/users/role.js";
import type { IUserActor } from "../../entities/users/user-actor.js";

// Qué roles puede consultar o gestionar cada rol. Es independiente de quién
// puede registrar cuentas: un TRAINER o HEAD_TRAINER no crea usuarios, pero
// sigue pudiendo ver y administrar los que ya tiene a su cargo.
const CAN_ACCESS: Readonly<Record<Role, readonly Role[]>> = {
    ADMIN: ["CLIENT", "TRAINER", "HEAD_TRAINER", "ADMIN"],
    HEAD_TRAINER: ["CLIENT", "TRAINER"],
    TRAINER: ["CLIENT"],
    CLIENT: [],
};

export class UserAccessPolicy {
    canAccess(actor: IUserActor, targetId: number, targetRole: Role): boolean {
        if (actor.idUser === targetId) return true;
        return CAN_ACCESS[actor.role].includes(targetRole);
    }
    // Listar todos los usuarios es exclusivo del ADMIN
    canList(role: Role): boolean {
        return role === "ADMIN";
    }
}
