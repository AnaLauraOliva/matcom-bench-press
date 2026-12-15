// Administrador tal como se lista
export interface IAdminSummary {
    readonly adminId: number;
    readonly name: string;
    readonly email: string;
    readonly phone: string | null;
    readonly active: boolean;
    readonly registerDate: Date;
}
