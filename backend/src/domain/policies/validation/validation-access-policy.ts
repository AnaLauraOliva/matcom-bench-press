import type { Role } from "../../entities/users/role.js";

// La validación de rutinas es competencia exclusiva de los jefes de sala.
export class ValidationAccessPolicy {
    canValidate(role: Role): boolean {
        return role === "HEAD_TRAINER";
    }
}
