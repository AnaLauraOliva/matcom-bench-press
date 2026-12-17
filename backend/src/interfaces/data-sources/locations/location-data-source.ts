import type {
    ILocationFilters,
    ILocationPagination,
} from "../../../application/gateways/locations/location-gateway.js";
import type { ILocationData } from "../../../domain/entities/locations/location.js";

// Una sede tal como la entrega el almacenamiento.
export interface ILocationRecord {
    readonly id: number;
    readonly name: string;
    readonly address: string;
}

// Sede con la cantidad de clientes asociados, para los listados administrativos.
export interface ILocationRecordWithClients extends ILocationRecord {
    readonly clientsCount: number;
}

export interface ILocationRecordPage {
    readonly records: readonly ILocationRecordWithClients[];
    readonly total: number;
}

export type InsertLocationOutcome =
    | { readonly status: "created"; readonly record: ILocationRecordWithClients }
    | { readonly status: "duplicate" };

export type UpdateLocationOutcome =
    | { readonly status: "updated"; readonly record: ILocationRecordWithClients }
    | { readonly status: "not-found" }
    | { readonly status: "duplicate" };

export type DeleteLocationOutcome = "deleted" | "not-found" | "in-use";

export interface ILocationDataSource {
    existsById(idLocation: number): Promise<boolean>;
    // Ordenadas alfabéticamente por nombre.
    findAll(): Promise<ILocationRecord[]>;
    findById(locationId: number): Promise<ILocationRecord | null>;
    // Sin distinguir mayúsculas de minúsculas.
    findByName(locationName: string): Promise<ILocationRecord | null>;
    insert(location: ILocationData): Promise<InsertLocationOutcome>;
    update(
        locationId: number,
        location: ILocationData,
    ): Promise<UpdateLocationOutcome>;
    deleteById(locationId: number): Promise<DeleteLocationOutcome>;
    search(
        filters: ILocationFilters,
        pagination: ILocationPagination,
    ): Promise<ILocationRecordPage>;
}
