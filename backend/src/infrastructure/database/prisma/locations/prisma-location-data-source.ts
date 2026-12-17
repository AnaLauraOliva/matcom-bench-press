import type {
    DeleteLocationOutcome,
    InsertLocationOutcome,
    ILocationDataSource,
    ILocationRecord,
    ILocationRecordPage,
    ILocationRecordWithClients,
    UpdateLocationOutcome,
} from "../../../../interfaces/data-sources/locations/location-data-source.js";
import type {
    ILocationFilters,
    ILocationPagination,
} from "../../../../application/gateways/locations/location-gateway.js";
import type { ILocationData } from "../../../../domain/entities/locations/location.js";
import type { Prisma, PrismaClient } from "../../generated/client.js";


// Detecta errores de Prisma por su código, sin depender de las clases generadas.
function hasPrismaCode(error: unknown, code: string): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code: unknown }).code === code
    );
}

function toRecord(row: {
    readonly idLocation: number;
    readonly name: string;
    readonly address: string;
}): ILocationRecord {
    return {
        id: row.idLocation,
        name: row.name,
        address: row.address,
    };
}

function toRecordWithClients(row: {
    readonly idLocation: number;
    readonly name: string;
    readonly address: string;
    readonly _count: { readonly clients: number };
}): ILocationRecordWithClients {
    return {
        ...toRecord(row),
        clientsCount: row._count.clients,
    };
}

const locationSelect = {
    idLocation: true,
    name: true,
    address: true,
} as const;

const locationWithClientsSelect = {
    idLocation: true,
    name: true,
    address: true,
    _count: { select: { clients: true } },
} as const;

interface LocationWhere {
    readonly name?: { readonly contains: string; readonly mode: "insensitive" };
}

// Orden de la gestión de sedes, incluida la cantidad de clientes.
function locationSearchOrderBy(
    filters: ILocationFilters,
): Prisma.LocationOrderByWithRelationInput[] {
    const dir = filters.sortOrder ?? "asc";
    switch (filters.sortBy) {
        case "idLocation":
            return [{ idLocation: dir }];
        case "address":
            return [{ address: dir }, { idLocation: "asc" }];
        case "clientsCount":
            return [
                { clients: { _count: dir } },
                { name: "asc" },
                { idLocation: "asc" },
            ];
        case "name":
        case undefined:
            return [{ name: dir }, { idLocation: "asc" }];
    }
}

export class PrismaLocationDataSource implements ILocationDataSource {
    constructor(private readonly prisma: PrismaClient) {}

    async existsById(idLocation: number): Promise<boolean> {
        const total = await this.prisma.location.count({
            where: { idLocation: idLocation },
        });
        return total > 0;
    }

    async findAll(): Promise<ILocationRecord[]> {
        const rows = await this.prisma.location.findMany({
            select: locationSelect,
            orderBy: { name: "asc" },
        });
        return rows.map(toRecord);
    }

    async findById(locationId: number): Promise<ILocationRecord | null> {
        const row = await this.prisma.location.findUnique({
            where: { idLocation: locationId },
            select: locationSelect,
        });
        return row ? toRecord(row) : null;
    }

    async findByName(locationName: string): Promise<ILocationRecord | null> {
        const row = await this.prisma.location.findFirst({
            where: { name: { equals: locationName, mode: "insensitive" } },
            select: locationSelect,
        });
        return row ? toRecord(row) : null;
    }

    async insert(location: ILocationData): Promise<InsertLocationOutcome> {
        try {
            const row = await this.prisma.location.create({
                data: {
                    name: location.name,
                    address: location.address,
                },
                select: locationWithClientsSelect,
            });
            return { status: "created", record: toRecordWithClients(row) };
        } catch (error) {
            // P2002: ya existe una sede con ese nombre (restricción UNIQUE).
            // Se decidió usar P2002 ya que el único valor no llave que tiene 
            // restricción UNIQUE es name y la llave es autoincremental
            if (hasPrismaCode(error, "P2002")) return { status: "duplicate" };
            throw error;
        }
    }

    async update(
        locationId: number,
        location: ILocationData,
    ): Promise<UpdateLocationOutcome> {
        try {
            const row = await this.prisma.location.update({
                where: { idLocation: locationId },
                data: {
                    name: location.name,
                    address: location.address,
                },
                select: locationWithClientsSelect,
            });
            return { status: "updated", record: toRecordWithClients(row) };
        } catch (error) {
            // P2025: la sede que se quiere actualizar no existe.
            if (hasPrismaCode(error, "P2025")) return { status: "not-found" };
            // P2002: el nuevo nombre ya pertenece a otra sede.
            if (hasPrismaCode(error, "P2002")) return { status: "duplicate" };
            throw error;
        }
    }

    async deleteById(locationId: number): Promise<DeleteLocationOutcome> {
        const existing = await this.prisma.location.findUnique({
            where: { idLocation: locationId },
            select: { idLocation: true, _count: { select: { clients: true } } },
        });
        if (!existing) return "not-found";
        if (existing._count.clients > 0) return "in-use";

        try {
            await this.prisma.location.delete({
                where: { idLocation: locationId },
            });
            return "deleted";
        } catch (error) {
            // P2025: otra petición la eliminó entre la consulta y el borrado.
            if (hasPrismaCode(error, "P2025")) return "not-found";
            // P2003: apareció un cliente asociado entre la consulta y el borrado.
            if (hasPrismaCode(error, "P2003")) return "in-use";
            throw error;
        }
    }

    async search(
        filters: ILocationFilters,
        pagination: ILocationPagination,
    ): Promise<ILocationRecordPage> {
        const where: LocationWhere = filters.search
            ? { name: { contains: filters.search, mode: "insensitive" } }
            : {};
        const skip = (pagination.page - 1) * pagination.limit;

        const [rows, total] = await Promise.all([
            this.prisma.location.findMany({
                where,
                select: locationWithClientsSelect,
                orderBy: locationSearchOrderBy(filters),
                skip,
                take: pagination.limit,
            }),
            this.prisma.location.count({ where }),
        ]);

        return {
            records: rows.map(toRecordWithClients),
            total,
        };
    }
}
