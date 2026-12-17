import { LocationAccessPolicy } from "../../../../domain/policies/locations/location-access-policy.js";
import { LocationAccessDeniedError } from "../../../errors/shared/application-errors.js";
import { ILocationGateway } from "../../../gateways/locations/location-gateway.js";
import { toLocationExtendedResponse } from "../../../models/locations/create-location-response.js";
import {
    IListLocationsInputBoundary,
    IListLocationsOutputBoundary,
    IListLocationsRequest,
} from "./list-locations-with-access-boundaries.js";

export class ListLocationsWithAccessInteractor implements IListLocationsInputBoundary {
    constructor(
        private readonly locations: ILocationGateway,
        private readonly access: LocationAccessPolicy,
    ) {}
    async execute(
        { actor, filters, page, limit }: IListLocationsRequest,
        output: IListLocationsOutputBoundary,
    ): Promise<void> {
        if (!this.access.canView(actor.role)) {
            output.presentFailure(new LocationAccessDeniedError(actor.role));
            return;
        }

        const result = await this.locations.search(filters, { page, limit });
        output.presentSuccess({
            items: result.locations.map(toLocationExtendedResponse),
            page,
            limit,
            total: result.total,
            totalPages: Math.ceil(result.total / limit),
        });
    }
}
