import type { IAdminFilters } from "../../../application/gateways/admin-gateway.js";
import type {
    IAdminDataSource,
    IAdminRecord,
} from "../../../interfaces/data-sources/admin-data-source.js";
import type { Prisma, PrismaClient } from "../generated/client.js";

const adminSelect = {
    idAdmin: true,
    user: { select: { name: true, email: true, phone: true, active: true, registerDate: true } },
} satisfies Prisma.AdminSelect;

function adminWhere(filters: IAdminFilters): Prisma.AdminWhereInput {
    // Las cuentas eliminadas (nombre anonimizado a null) nunca se listan
    const and: Prisma.AdminWhereInput[] = [{ user: { name: { not: null } } }];
    if (filters.search !== undefined) {
        and.push({ user: { name: { contains: filters.search, mode: "insensitive" } } });
    }
    if (filters.active !== undefined) and.push({ user: { active: filters.active } });
    return { AND: and };
}

function adminOrderBy(
    filters: IAdminFilters,
): Prisma.AdminOrderByWithRelationInput[] {
    const dir = filters.sortOrder ?? "asc";
    switch (filters.sortBy) {
        case "registerDate":
            return [{ user: { registerDate: dir } }, { idAdmin: "asc" }];
        case "name":
        case undefined:
            return [{ user: { name: dir } }, { idAdmin: "asc" }];
    }
}

/** Consultas Prisma sobre administradores. */
export class PrismaAdminDataSource implements IAdminDataSource {
    constructor(private readonly prisma: PrismaClient) {}

    async findMany(
        filters: IAdminFilters,
    ): Promise<{ records: IAdminRecord[]; total: number }> {
        const where = adminWhere(filters);
        const [total, rows] = await this.prisma.$transaction([
            this.prisma.admin.count({ where }),
            this.prisma.admin.findMany({
                where,
                select: adminSelect,
                orderBy: adminOrderBy(filters),
                skip: (filters.page - 1) * filters.limit,
                take: filters.limit,
            }),
        ]);
        const records = rows.map((r) => ({
            idAdmin: r.idAdmin,
            name: r.user.name ?? "",
            email: r.user.email,
            phone: r.user.phone,
            active: r.user.active,
            registerDate: r.user.registerDate,
        }));
        return { records, total };
    }
}
