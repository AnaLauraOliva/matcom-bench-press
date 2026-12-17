import { ILocationWithClients } from "../../../domain/entities/locations/location.js";

export interface ILocationExtendedResponse {
    readonly idLocation: number;
    readonly name: string;
    readonly address: string;
    readonly clientsCount: number;
}

export function toLocationExtendedResponse(
    location: ILocationWithClients,
): ILocationExtendedResponse {
    return {
        idLocation: location.idLocation,
        name: location.name,
        address: location.address,
        clientsCount: location.clientsCount,
    };
}
