import type { Role } from "../../entities/users/role.js";

// El reporte expone datos de varios clientes: un CLIENT no puede consultarlo
export class AdjustmentPerformancePolicy {
    canView(role: Role): boolean {
        return role === "ADMIN" || role === "TRAINER" || role === "HEAD_TRAINER";
    }
}
