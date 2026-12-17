import type { IUserListFilters } from "../../../../application/gateways/users/user-list-gateway.js";
import type {
    IUserListDataSource,
    IUserListRecord,
} from "../../../../interfaces/data-sources/users/user-list-data-source.js";
import type { Prisma, PrismaClient } from "../../generated/client.js";

const userSelect = {
    idUser: true,
    name: true,
    email: true,
    phone: true,
    active: true,
    registerDate: true,
    admin: { select: { idAdmin: true } },
    trainer: { select: { headTrainer: { select: { idHeadTrainer: true } } } },
    client: { select: { idClient: true } },
} satisfies Prisma.UserSelect;

function userWhere(filters: IUserListFilters): Prisma.UserWhereInput {
    // Las cuentas eliminadas (nombre anonimizado a null) nunca se listan
    const and: Prisma.UserWhereInput[] = [{ name: { not: null } }];
    if (filters.search !== undefined) {
        and.push({ name: { contains: filters.search, mode: "insensitive" } });
    }
    if (filters.active !== undefined) and.push({ active: filters.active });
    switch (filters.role) {
        case "ADMIN":
            and.push({ admin: { isNot: null } });
            break;
        case "HEAD_TRAINER":
            and.push({ trainer: { is: { headTrainer: { isNot: null } } } });
            break;
        case "TRAINER":
            and.push({ trainer: { is: { headTrainer: { is: null } } } });
            break;
        case "CLIENT":
            and.push({ client: { isNot: null } });
            break;
        case undefined:
            break;
    }
    return { AND: and };
}

function userOrderBy(
    filters: IUserListFilters,
): Prisma.UserOrderByWithRelationInput[] {
    const dir = filters.sortOrder ?? "asc";
    switch (filters.sortBy) {
        case "registerDate":
            return [{ registerDate: dir }, { idUser: "asc" }];
        case "name":
        case undefined:
            return [{ name: dir }, { idUser: "asc" }];
    }
}

/** Consultas Prisma sobre todos los usuarios y su rol. */
export class PrismaUserListDataSource implements IUserListDataSource {
    constructor(private readonly prisma: PrismaClient) {}

    async findMany(
        filters: IUserListFilters,
    ): Promise<{ records: IUserListRecord[]; total: number }> {
        const where = userWhere(filters);
        const [total, rows] = await this.prisma.$transaction([
            this.prisma.user.count({ where }),
            this.prisma.user.findMany({
                where,
                select: userSelect,
                orderBy: userOrderBy(filters),
                skip: (filters.page - 1) * filters.limit,
                take: filters.limit,
            }),
        ]);
        const records = rows.map((r) => ({
            idUser: r.idUser,
            name: r.name ?? "",
            email: r.email,
            phone: r.phone,
            active: r.active,
            registerDate: r.registerDate,
            isAdmin: r.admin !== null,
            isTrainer: r.trainer !== null,
            isHeadTrainer: r.trainer?.headTrainer !== null && r.trainer?.headTrainer !== undefined,
            isClient: r.client !== null,
        }));
        return { records, total };
    }
}
