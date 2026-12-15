import type { IAdminSummary } from "../../domain/entities/admin-summary.js";

export interface IAdminSummaryResponse {
    readonly adminId: number;
    readonly name: string;
    readonly email: string;
    readonly phone: string | null;
    readonly active: boolean;
    readonly registerDate: Date;
}

export function toAdminSummaryResponse(admin: IAdminSummary): IAdminSummaryResponse {
    return {
        adminId: admin.adminId,
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        active: admin.active,
        registerDate: admin.registerDate,
    };
}
