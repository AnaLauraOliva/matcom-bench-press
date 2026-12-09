import {
    ILocation,
    ILocationData,
    ILocationWithClients,
} from "../../domain/entities/location.js";
// Contrato de acceso a las sedes
export interface ILocationFilters {
    readonly search?: string | undefined; // Parte del nombre, sin distinguir mayúsculas
}
export interface ILocationPagination {
    readonly page: number;
    readonly limit: number;
}

export interface ILocationPage {
    readonly locations: readonly ILocationWithClients[];
    readonly total: number;
}

export type CreateLocationResult =
    | { readonly status: "created"; readonly location: ILocationWithClients }
    | { readonly status: "duplicate" };

export type UpdateLocationResult =
    | { readonly status: "updated"; readonly location: ILocationWithClients }
    | { readonly status: "not-found" }
    | { readonly status: "duplicate" };

export type DeleteLocationResult = "deleted" | "not-found" | "in-use";
export interface ILocationGateway {
    existsById(idLocation: number): Promise<boolean>;
    findAll(): Promise<ILocation[]>;
    findById(locationId: number): Promise<ILocation | null>;
    create(newLocation: ILocationData): Promise<CreateLocationResult>;
    findByName(locationName: string): Promise<ILocation | null>;
    update(
        locationId: number,
        updatedLocation: ILocationData,
    ): Promise<UpdateLocationResult>;
    delete(locationId: number): Promise<DeleteLocationResult>;
    search(
        filters: ILocationFilters,
        pagination: ILocationPagination,
    ): Promise<ILocationPage>;
}
