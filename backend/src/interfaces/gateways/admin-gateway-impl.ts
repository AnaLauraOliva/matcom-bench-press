import type {
    IAdminFilters,
    IAdminGateway,
    IAdminPage,
} from "../../application/gateways/admin-gateway.js";
import type { IAdminSummary } from "../../domain/entities/admin-summary.js";
import type { IAdminDataSource, IAdminRecord } from "../data-sources/admin-data-source.js";

function toAdminSummary(record: IAdminRecord): IAdminSummary {
    return {
        adminId: record.idAdmin,
        name: record.name,
        email: record.email,
        phone: record.phone,
        active: record.active,
        registerDate: record.registerDate,
    };
}

// Implementación del contrato de administradores sobre su fuente de datos
export class AdminGatewayImpl implements IAdminGateway {
    constructor(private readonly dataSource: IAdminDataSource) {}
    async findMany(filters: IAdminFilters): Promise<IAdminPage> {
        const { records, total } = await this.dataSource.findMany(filters);
        return { items: records.map(toAdminSummary), total };
    }
}
