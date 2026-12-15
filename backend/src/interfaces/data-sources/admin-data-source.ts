import type { IAdminFilters } from "../../application/gateways/admin-gateway.js";

export interface IAdminRecord {
    readonly idAdmin: number;
    readonly name: string;
    readonly email: string;
    readonly phone: string | null;
    readonly active: boolean;
    readonly registerDate: Date;
}

export interface IAdminDataSource {
    findMany(filters: IAdminFilters): Promise<{ records: IAdminRecord[]; total: number }>;
}
