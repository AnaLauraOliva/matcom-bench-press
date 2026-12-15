import type { IAdminSummary } from "../../domain/entities/admin-summary.js";

export const ADMIN_SORT_FIELDS = ["name", "registerDate"] as const;
export type AdminSortField = (typeof ADMIN_SORT_FIELDS)[number];

export interface IAdminFilters {
    readonly search?: string | undefined;
    readonly active?: boolean | undefined;
    readonly sortBy?: AdminSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
    readonly page: number;
    readonly limit: number;
}

export interface IAdminPage {
    readonly items: IAdminSummary[];
    readonly total: number;
}

// Contrato de lectura de administradores
export interface IAdminGateway {
    findMany(filters: IAdminFilters): Promise<IAdminPage>;
}
