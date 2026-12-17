import { CreateLocationInteractor } from "../../application/use-cases/locations/create-location/create-location-interactor.js";
import { DeleteLocationInteractor } from "../../application/use-cases/locations/delete-location/delete-location-interactor.js";
import { ListLocationsInteractor } from "../../application/use-cases/locations/list-locations/list-locations-interactor.js";
import { ListLocationsWithAccessInteractor } from "../../application/use-cases/locations/list-locations-with-access/list-locations-with-access-interactor.js";
import { UpdateLocationInteractor } from "../../application/use-cases/locations/update-location/update-location-interactor.js";
import type { ILocationGateway } from "../../application/gateways/locations/location-gateway.js";
import { LocationAccessPolicy } from "../../domain/policies/locations/location-access-policy.js";
import { CreateLocationController } from "../../interfaces/controllers/locations/create-location-controller.js";
import { DeleteLocationController } from "../../interfaces/controllers/locations/delete-location-controller.js";
import { ListLocationsWithAccessController } from "../../interfaces/controllers/locations/list-locations-with-access-controller.js";
import { ListLocationsController } from "../../interfaces/controllers/locations/location-controller.js";
import { UpdateLocationController } from "../../interfaces/controllers/locations/update-location-controller.js";
import type { SessionResolver } from "../../interfaces/http/session-resolver.js";

export interface LocationModuleDependencies {
    readonly locationGateway: ILocationGateway;
    readonly sessions: SessionResolver;
}

// Cableado de la funcionalidad de sedes.
export function createLocationControllers({
    locationGateway,
    sessions,
}: LocationModuleDependencies) {
    // Círculo 1: las reglas de negocio.
    const accessPolicy = new LocationAccessPolicy();

    // Círculo 2: los casos de uso.
    const listLocations = new ListLocationsInteractor(locationGateway);
    const listLocationsWithAccess = new ListLocationsWithAccessInteractor(
        locationGateway,
        accessPolicy,
    );
    const createLocation = new CreateLocationInteractor(
        locationGateway,
        accessPolicy,
    );
    const updateLocation = new UpdateLocationInteractor(
        locationGateway,
        accessPolicy,
    );
    const deleteLocation = new DeleteLocationInteractor(
        locationGateway,
        accessPolicy,
    );

    // Círculo 3: los controladores.
    return {
        listLocations: new ListLocationsController(listLocations),
        listLocationsWithAccess: new ListLocationsWithAccessController(
            sessions,
            listLocationsWithAccess,
        ),
        createLocation: new CreateLocationController(
            sessions,
            createLocation,
        ),
        updateLocation: new UpdateLocationController(
            sessions,
            updateLocation,
        ),
        deleteLocation: new DeleteLocationController(
            sessions,
            deleteLocation,
        ),
    };
}
