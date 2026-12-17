import type {
    IAssignableClientDataSource,
    IAssignableClientRecord,
} from "../../../../interfaces/data-sources/assignments/assignable-client-data-source.js";
import type { PrismaClient } from "../prisma-client.js";

// El rol de cliente se deduce de que el id exista en la tabla Cliente
export class PrismaAssignableClientDataSource
    implements IAssignableClientDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async findById(idClient: number): Promise<IAssignableClientRecord | null> {
        const row = await this.prisma.client.findUnique({
            where: { idClient },
            select: { idClient: true, user: { select: { active: true } } },
        });
        if (!row) return null;
        return { idClient: row.idClient, isActive: row.user.active };
    }
}
