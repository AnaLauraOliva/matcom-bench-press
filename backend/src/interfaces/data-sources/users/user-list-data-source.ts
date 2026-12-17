import type { IUserListFilters } from "../../../application/gateways/users/user-list-gateway.js";

export interface IUserListRecord {
    readonly idUser: number;
    readonly name: string;
    readonly email: string;
    readonly phone: string | null;
    readonly active: boolean;
    readonly registerDate: Date;
    readonly isAdmin: boolean;
    readonly isTrainer: boolean;
    readonly isHeadTrainer: boolean;
    readonly isClient: boolean;
}

export interface IUserListDataSource {
    findMany(filters: IUserListFilters): Promise<{ records: IUserListRecord[]; total: number }>;
}
