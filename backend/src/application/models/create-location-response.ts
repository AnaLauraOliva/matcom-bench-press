import { ILocation } from "../../domain/entities/location.js";

export interface ILocationExtendedResponse {
    readonly idLocation: number;
    readonly name: string;
    readonly address: string;
}

export function toLocationExtendedResponse(
    location: ILocation,
): ILocationExtendedResponse {
    return {
        idLocation: location.idLocation,
        name: location.name,
        address: location.address,
    };
}
