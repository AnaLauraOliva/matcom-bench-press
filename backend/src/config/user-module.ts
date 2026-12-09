import { UserAccessChecker } from "../application/services/user-access-checker.js";
import { DeactivateUserInteractor } from "../application/use-cases/deactivate-user/deactivate-user-interactor.js";
import { DeleteUserInteractor } from "../application/use-cases/delete-user/delete-user-interactor.js";
import { GetUserInteractor } from "../application/use-cases/get-user/get-user-interactor.js";
import { UpdateUserInteractor } from "../application/use-cases/update-user/update-user-interactor.js";
import { RegistrationPolicy } from "../domain/policies/registration-policy.js";
import { UserAccessPolicy } from "../domain/policies/user-access-policy.js";
import type { ILocationGateway } from "../application/gateways/location-gateway.js";
import type { IPasswordHashGateway } from "../application/gateways/password-hash-gateway.js";
import type { IUserGateway } from "../application/gateways/user-gateway.js";
import type { IUserProfileGateway } from "../application/gateways/user-profile-gateway.js";
import { DeactivateUserController } from "../interfaces/controllers/deactivate-user-controller.js";
import { DeleteUserController } from "../interfaces/controllers/delete-user-controller.js";
import { GetUserController } from "../interfaces/controllers/get-user-controller.js";
import { UpdateUserController } from "../interfaces/controllers/update-user-controller.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";

export interface UserModuleDependencies {
    readonly userGateway: IUserGateway;
    readonly userProfileGateway: IUserProfileGateway;
    readonly locationGateway: ILocationGateway;
    readonly passwordHasher: IPasswordHashGateway;
    readonly sessions: SessionResolver;
}

// Cableado de la consulta y administración de usuarios.
export function createUserControllers({
    userGateway,
    userProfileGateway,
    locationGateway,
    passwordHasher,
    sessions,
}: UserModuleDependencies) {
    // Círculo 1: las reglas de negocio.
    const registrationPolicy = new RegistrationPolicy();
    const accessPolicy = new UserAccessPolicy(registrationPolicy);

    // Círculo 2: el servicio compartido y los casos de uso.
    const accessChecker = new UserAccessChecker(userProfileGateway, accessPolicy);
    const getUser = new GetUserInteractor(accessChecker);
    const updateUser = new UpdateUserInteractor(
        accessChecker,
        userGateway,
        userProfileGateway,
        locationGateway,
        passwordHasher,
    );
    const deleteUser = new DeleteUserInteractor(accessChecker, userProfileGateway);
    const deactivateUser = new DeactivateUserInteractor(
        accessChecker,
        userProfileGateway,
    );

    // Círculo 3: los controladores.
    return {
        getUser: new GetUserController(sessions, getUser),
        updateUser: new UpdateUserController(sessions, updateUser),
        deleteUser: new DeleteUserController(sessions, deleteUser),
        deactivateUser: new DeactivateUserController(sessions, deactivateUser),
    };
}
