import type { IUser } from "../../../../domain/entities/users/user.js";
import type { RegistrationPolicy } from "../../../../domain/policies/users/registration-policy.js";
import { EmailAlreadyExistsError, InvalidLocationError, RegistrationNotAllowedError, PhoneAlreadyExistsError } from "../../../errors/shared/application-errors.js";
import type { ILocationGateway } from "../../../gateways/locations/location-gateway.js";
import type { IPasswordHashGateway } from "../../../gateways/auth/password-hash-gateway.js";
import type { IUserGateway } from "../../../gateways/users/user-gateway.js";
import { toUserResponse } from "../../../models/users/user-response.js";
import type { IRegisterUserInputBoundary, IRegisterUserOutputBoundary, IRegisterUserRequest } from "./register-user-boundaries.js";

export class RegisterUserInteractor implements IRegisterUserInputBoundary {
    constructor(
        private readonly users: IUserGateway,
        private readonly locations: ILocationGateway,
        private readonly passwordHasher: IPasswordHashGateway,
        private readonly registrationPolicy: RegistrationPolicy
    ){}

    async execute({actorRole, data}: IRegisterUserRequest, output: IRegisterUserOutputBoundary): Promise<void> {
        if (!this.registrationPolicy.canRegister(actorRole, data.role)){
            output.presentFailure(new RegistrationNotAllowedError(actorRole, data.role));
            return;
        }

        if (await this.users.findByEmail(data.email)){
            output.presentFailure(new EmailAlreadyExistsError());
            return;
        }

        if ( data.role === 'CLIENT' && !(await this.locations.existsById(data.idLocation))){
            output.presentFailure(new InvalidLocationError());
            return;
        }

        const { password, ...rest } = data;
        const passwordHash = await this.passwordHasher.hash(password);

        let created: IUser;
        try {
            created = await this.users.create({...rest, passwordHash});
        } catch(error){
            if(error instanceof EmailAlreadyExistsError || error instanceof PhoneAlreadyExistsError) {
                output.presentFailure(error);
                return;
            }
            throw error;
        }
        
        output.presentSuccess({user: toUserResponse(created)});
    }

}