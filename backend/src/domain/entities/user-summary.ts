import type { Role } from "./role.js";

// Usuario tal como se lista
export interface IUserSummary {
    readonly idUser: number;
    readonly name: string;
    readonly email: string;
    readonly phone: string | null;
    readonly role: Role;
    readonly active: boolean;
    readonly registerDate: Date;
}
