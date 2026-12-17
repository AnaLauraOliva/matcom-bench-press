import { ILocationData } from "../../../../domain/entities/locations/location.js";
import { LocationAccessPolicy } from "../../../../domain/policies/locations/location-access-policy.js";
import {
    LocationAccessDeniedError,
    LocationAlreadyExistsError,
    LocationNotFoundError,
} from "../../../errors/shared/application-errors.js";
import { ILocationGateway } from "../../../gateways/locations/location-gateway.js";
import { toLocationExtendedResponse } from "../../../models/locations/create-location-response.js";
import {
    IUpdateLocationInputBoundary,
    IUpdateLocationOutputBoundary,
    IUpdateLocationRequest,
} from "./update-location-boundaries.js";

export class UpdateLocationInteractor implements IUpdateLocationInputBoundary {
    constructor(
        private readonly location: ILocationGateway,
        private readonly policy: LocationAccessPolicy,
    ) {}
    async execute(
        { actor, locationId, changes }: IUpdateLocationRequest,
        output: IUpdateLocationOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canManage(actor.role)) {
            output.presentFailure(new LocationAccessDeniedError(actor.role));
            return;
        }

        const current = await this.location.findById(locationId);
        if (!current) {
            output.presentFailure(new LocationNotFoundError());
            return;
        }

        // Lo que no se envía se conserva
        const updated: ILocationData = {
            // Esto significa si changes.name es nulo name vale lo mismo que current.name
            name: changes.name ?? current.name,
            address: changes.address ?? current.address,
        };

        // El nombre de una sede no puede coincidir con el de OTRA sede (con el suyo propio sí)
        const sameName = await this.location.findByName(updated.name);
        if(sameName && sameName.idLocation != locationId){
            output.presentFailure(new LocationAlreadyExistsError());
            return;
        }

        const result = await this.location.update(locationId, updated);
        if(result.status === 'not-found'){
            output.presentFailure(new LocationNotFoundError());
            return;
        }
        if(result.status === 'duplicate'){
            output.presentFailure(new LocationAlreadyExistsError());
            return;
        }

        output.presentSuccess({location: toLocationExtendedResponse(result.location)});
    }
}
