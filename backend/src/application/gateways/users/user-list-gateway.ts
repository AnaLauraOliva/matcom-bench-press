import type { Role } from "../../../domain/entities/users/role.js";
import type { IUserSummary } from "../../../domain/entities/users/user-summary.js";

export const USER_LIST_SORT_FIELDS = ["name", "registerDate"] as const;
export type UserListSortField = (typeof USER_LIST_SORT_FIELDS)[number];

export interface IUserListFilters {
    readonly search?: string | undefined;
    readonly active?: boolean | undefined;
    readonly role?: Role | undefined;
    readonly sortBy?: UserListSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
    readonly page: number;
    readonly limit: number;
}

export interface IUserListPage {
    readonly items: IUserSummary[];
    readonly total: number;
}

// Contrato de lectura de todos los usuarios
export interface IUserListGateway {
    findMany(filters: IUserListFilters): Promise<IUserListPage>;
}
