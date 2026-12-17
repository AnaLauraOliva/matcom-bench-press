import { LoginInteractor } from "../../application/use-cases/auth/login/login-interactor.js";
import { RegisterUserInteractor } from "../../application/use-cases/users/register-user/register-user-interactor.js";
import { RegistrationPolicy } from "../../domain/policies/users/registration-policy.js";
import { LoginController } from "../../interfaces/controllers/auth/login-controller.js";
import { RegisterUserController } from "../../interfaces/controllers/users/register-user-controller.js";
import type { ILocationGateway } from "../../application/gateways/locations/location-gateway.js";
import type { IPasswordHashGateway } from "../../application/gateways/auth/password-hash-gateway.js";
import type { ITokenGateway } from "../../application/gateways/auth/token-gateway.js";
import type { IUserGateway } from "../../application/gateways/users/user-gateway.js";
import type { SessionResolver } from "../../interfaces/http/session-resolver.js";

export interface AuthModuleDependencies {
    readonly userGateway: IUserGateway;
    readonly locationGateway: ILocationGateway;
    readonly passwordHasher: IPasswordHashGateway;
    readonly tokenGateway: ITokenGateway;
    readonly sessions: SessionResolver;
}

// Cableado de la funcionalidad de autenticación (login y auto-registro).
export function createAuthControllers({
    userGateway,
    locationGateway,
    passwordHasher,
    tokenGateway,
    sessions,
}: AuthModuleDependencies) {
    // Círculo 1: la regla de negocio del registro.
    const registrationPolicy = new RegistrationPolicy();

    // Círculo 2: los casos de uso.
    const login = new LoginInteractor(userGateway, passwordHasher, tokenGateway);
    const registerUser = new RegisterUserInteractor(
        userGateway,
        locationGateway,
        passwordHasher,
        registrationPolicy,
    );

    // Círculo 3: los controladores.
    return {
        login: new LoginController(login),
        registerUser: new RegisterUserController(registerUser, sessions),
    };
}
