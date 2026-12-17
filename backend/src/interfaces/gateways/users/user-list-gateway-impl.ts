import type { Role } from "../../../domain/entities/users/role.js";
import type { IUserSummary } from "../../../domain/entities/users/user-summary.js";
import type {
    IUserListFilters,
    IUserListGateway,
    IUserListPage,
} from "../../../application/gateways/users/user-list-gateway.js";
import type {
    IUserListDataSource,
    IUserListRecord,
} from "../../data-sources/users/user-list-data-source.js";

// El rol no se guarda como un dato: se deduce de la tabla de rol del usuario.
function deriveRole(record: IUserListRecord): Role {
    if (record.isAdmin) return "ADMIN";
    if (record.isTrainer) {
        return record.isHeadTrainer ? "HEAD_TRAINER" : "TRAINER";
    }
    if (record.isClient) return "CLIENT";
    throw new Error(
        `El usuario no tiene ningún rol asociado (datos inconsistentes).`,
    );
}

function toUserSummary(record: IUserListRecord): IUserSummary {
    return {
        idUser: record.idUser,
        name: record.name,
        email: record.email,
        phone: record.phone,
        role: deriveRole(record),
        active: record.active,
        registerDate: record.registerDate,
    };
}

// Implementación del contrato de usuarios sobre su fuente de datos
export class UserListGatewayImpl implements IUserListGateway {
    constructor(private readonly dataSource: IUserListDataSource) {}
    async findMany(filters: IUserListFilters): Promise<IUserListPage> {
        const { records, total } = await this.dataSource.findMany(filters);
        return { items: records.map(toUserSummary), total };
    }
}
