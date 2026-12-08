import { ILocation, ILocationData } from "../../domain/entities/location.js";
// Contrato de acceso a las sedes

export type CreateLocationResult =
    | { readonly status: "created"; readonly location: ILocation }
    | { readonly status: "duplicated" };

export type UpdateLocationResult =
    | { readonly status: "updated"; readonly location: ILocation }
    | { readonly status: "not-found" }
    | { readonly status: "duplicate" };

export type DeleteLocationResult = "deleted" | "not-found" | "in-use";
export interface ILocationGateway {
    existsById(idLocation: number): Promise<boolean>;
    findAll(): Promise<ILocation[]>;
    findById(locationId: number): Promise<ILocation | null>;
    create(newLocation: ILocationData): Promise<CreateLocationResult>;
    findByName(locationName: string): Promise<ILocation | null>;
    update(locationId: number, updatedLocation: ILocationData): Promise<UpdateLocationResult>;
    delete(locationId: number): Promise<DeleteLocationResult>;
}
