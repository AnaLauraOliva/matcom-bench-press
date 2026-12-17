import type { IAssignableClientGateway } from "../../../application/gateways/assignments/assignable-client-gateway.js";
import type { IAssignableClient } from "../../../domain/entities/assignments/assignable-client.js";
import type { IAssignableClientDataSource } from "../../data-sources/assignments/assignable-client-data-source.js";

export class AssignableClientGatewayImpl implements IAssignableClientGateway {
    constructor(private readonly dataSource: IAssignableClientDataSource) {}

    async findById(clientId: number): Promise<IAssignableClient | null> {
        const record = await this.dataSource.findById(clientId);
        if (!record) return null;
        return { id: record.idClient, isActive: record.isActive };
    }
}
