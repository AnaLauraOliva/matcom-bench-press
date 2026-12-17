import type { Role } from "../../../domain/entities/users/role.js";
import type { IUserSummary } from "../../../domain/entities/users/user-summary.js";

export interface IUserSummaryResponse {
    readonly idUser: number;
    readonly name: string;
    readonly email: string;
    readonly phone: string | null;
    readonly role: Role;
    readonly active: boolean;
    readonly registerDate: Date;
}

export function toUserSummaryResponse(user: IUserSummary): IUserSummaryResponse {
    return {
        idUser: user.idUser,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        active: user.active,
        registerDate: user.registerDate,
    };
}
