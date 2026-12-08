import { ILocation } from "../../../domain/entities/location.js";
import { CreateLocationPolicy } from "../../../domain/policies/location-access-policy.js";
import {
    LocationAccessDeniedError,
    LocationAlreadyExistsError,
} from "../../errors/application-errors.js";
import { ILocationGateway } from "../../gateways/location-gateway.js";
import { toCreateLocationResponse } from "../../models/create-location-response.js";
import {
    ICreateLocationInputBoundary,
    ICreateLocationOutputBoundary,
    ICreateLocationRequest,
} from "./create-location-boundaries.js";

export class CreateLocationInteractor implements ICreateLocationInputBoundary {
    constructor(
        private readonly locations: ILocationGateway,
        private readonly policy: CreateLocationPolicy,
    ) {}
    async execute(
        { actor, data }: ICreateLocationRequest,
        output: ICreateLocationOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canManage(actor.role)) {
            output.presentFailure(new LocationAccessDeniedError(actor.role));
            return;
        }
        if (await this.locations.existsByName(data.name)) {
            output.presentFailure(new LocationAlreadyExistsError());
            return;
        }
        let result: ILocation;
        try {
            result = await this.locations.create(data);
        } catch (error) {
            if (error instanceof LocationAlreadyExistsError) {
                output.presentFailure(error);
                return;
            }
            throw error;
        }
        output.presentSuccess({ location: toCreateLocationResponse(result) });
    }
}
