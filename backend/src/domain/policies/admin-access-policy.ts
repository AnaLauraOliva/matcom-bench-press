import type { Role } from "../entities/role.js";

// Solo un administrador puede consultar la lista de administradores
export class AdminAccessPolicy {
    canList(role: Role): boolean {
        return role === "ADMIN";
    }
}
