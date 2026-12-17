import type {
    ILocation,
    ILocationData,
    ILocationWithClients,
} from "../../../domain/entities/locations/location.js";
import type {
    CreateLocationResult,
    DeleteLocationResult,
    ILocationFilters,
    ILocationGateway,
    ILocationPage,
    ILocationPagination,
    UpdateLocationResult,
} from "../../../application/gateways/locations/location-gateway.js";
import type {
    ILocationDataSource,
    ILocationRecord,
    ILocationRecordWithClients,
} from "../../data-sources/locations/location-data-source.js";

export class LocationGatewayImpl implements ILocationGateway {
    constructor(private readonly dataSource: ILocationDataSource) {}

    async search(
        filters: ILocationFilters,
        pagination: ILocationPagination,
    ): Promise<ILocationPage> {
        const { records, total } = await this.dataSource.search(
            filters,
            pagination,
        );
        return {
            locations: records.map(toLocationWithClients),
            total,
        };
    }

    async findById(locationId: number): Promise<ILocation | null> {
        const record = await this.dataSource.findById(locationId);
        return record ? toLocation(record) : null;
    }

    async create(newLocation: ILocationData): Promise<CreateLocationResult> {
        const outcome = await this.dataSource.insert(newLocation);
        if (outcome.status === "duplicate") return { status: "duplicate" };
        // Se pone 0 porque no tiene sentido que una sede recién creada tenga clientes
        return {
            status: "created",
            location: { ...toLocationWithClients(outcome.record)},
        };
    }

    async findByName(locationName: string): Promise<ILocation | null> {
        const record = await this.dataSource.findByName(locationName);
        return record ? toLocation(record) : null;
    }

    async update(
        locationId: number,
        updatedLocation: ILocationData,
    ): Promise<UpdateLocationResult> {
        const outcome = await this.dataSource.update(locationId, updatedLocation);
        if(outcome.status==='updated'){
            return {status: 'updated', location: toLocationWithClients(outcome.record)}
        }
        return {status: outcome.status};
    }

    delete(locationId: number): Promise<DeleteLocationResult> {
        return this.dataSource.deleteById(locationId);
    }

    existsById(idLocation: number): Promise<boolean> {
        return this.dataSource.existsById(idLocation);
    }

    async findAll(): Promise<ILocation[]> {
        const records = await this.dataSource.findAll();
        return records.map(toLocation);
    }
}

// Traduce una sede del almacenamiento a la entidad del dominio.
function toLocation(record: ILocationRecord): ILocation {
    return {
        idLocation: record.id,
        name: record.name,
        address: record.address,
    };
}

// Igual que toLocation, pero conserva la cantidad de clientes asociados.
function toLocationWithClients(
    record: ILocationRecordWithClients,
): ILocationWithClients {
    return {
        ...toLocation(record),
        clientsCount: record.clientsCount,
    };
}
