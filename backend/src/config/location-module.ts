import { ListLocationsInteractor } from "../application/use-cases/list-locations/list-locations-interactor.js";
import type { ILocationGateway } from "../application/gateways/location-gateway.js";
import { ListLocationsController } from "../interfaces/controllers/location-controller.js";

export interface LocationModuleDependencies {
    readonly locationGateway: ILocationGateway;
}

// Cableado de la consulta de sedes.
export function createLocationControllers({
    locationGateway,
}: LocationModuleDependencies) {
    // Círculo 2: el caso de uso.
    const listLocations = new ListLocationsInteractor(locationGateway);

    // Círculo 3: el controlador.
    return {
        listLocations: new ListLocationsController(listLocations),
    };
}
