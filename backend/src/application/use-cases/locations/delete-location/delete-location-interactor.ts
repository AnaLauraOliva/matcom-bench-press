import { LocationAccessPolicy } from "../../../../domain/policies/locations/location-access-policy.js";
import { LocationAccessDeniedError, LocationInUseError, LocationNotFoundError } from "../../../errors/shared/application-errors.js";
import { ILocationGateway } from "../../../gateways/locations/location-gateway.js";
import {
    IDeleteLocationInputBoundary,
    IDeleteLocationOutputBoundary,
    IDeleteLocationRequest,
} from "./delete-location-boundaries.js";

export class DeleteLocationInteractor implements IDeleteLocationInputBoundary {
    constructor(
        private readonly locations: ILocationGateway,
        private readonly policy: LocationAccessPolicy,
    ) {}

    async execute(
        { actor, locationId }: IDeleteLocationRequest,
        output: IDeleteLocationOutputBoundary,
    ): Promise<void> {
        if( !this.policy.canManage(actor.role)) {
            output.presentFailure(new LocationAccessDeniedError(actor.role));
            return;
        }

        const result = await this.locations.delete(locationId);
        if(result === 'not-found'){
            output.presentFailure(new LocationNotFoundError());
            return;
        }
        if( result === 'in-use') {
            output.presentFailure(new LocationInUseError());
            return;
        }
        output.presentSuccess();
    }
}
