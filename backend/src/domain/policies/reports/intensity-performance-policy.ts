import type { Role } from "../../entities/users/role.js";

// El análisis expone rendimiento de varios clientes: un CLIENT no puede consultarlo
export class IntensityPerformancePolicy {
    canView(role: Role): boolean {
        return role === "ADMIN" || role === "TRAINER" || role === "HEAD_TRAINER";
    }
}
