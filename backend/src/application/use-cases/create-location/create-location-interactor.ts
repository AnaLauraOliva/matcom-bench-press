import { ILocation } from "../../../domain/entities/location.js";
import { LocationAccessPolicy } from "../../../domain/policies/location-access-policy.js";
import {
    LocationAccessDeniedError,
    LocationAlreadyExistsError,
} from "../../errors/application-errors.js";
import { ILocationGateway } from "../../gateways/location-gateway.js";
import { toLocationExtendedResponse } from "../../models/create-location-response.js";
import {
    ICreateLocationInputBoundary,
    ICreateLocationOutputBoundary,
    ICreateLocationRequest,
} from "./create-location-boundaries.js";

export class CreateLocationInteractor implements ICreateLocationInputBoundary {
    constructor(
        private readonly locations: ILocationGateway,
        private readonly policy: LocationAccessPolicy,
    ) {}
    async execute(
        { actor, data }: ICreateLocationRequest,
        output: ICreateLocationOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canManage(actor.role)) {
            output.presentFailure(new LocationAccessDeniedError(actor.role));
            return;
        }
        if (await this.locations.findByName(data.name)) {
            output.presentFailure(new LocationAlreadyExistsError());
            return;
        }

        const result = await this.locations.create(data);
        if (result.status === "duplicated") {
            // Una sede con ese nombre ya fue agregada
            output.presentFailure(new LocationAlreadyExistsError());
            return;
        }

        output.presentSuccess({
            location: toLocationExtendedResponse(result.location),
        });
    }
}
