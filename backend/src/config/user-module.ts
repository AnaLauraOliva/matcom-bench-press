import { UserAccessChecker } from "../application/services/user-access-checker.js";
import { DeactivateUserInteractor } from "../application/use-cases/deactivate-user/deactivate-user-interactor.js";
import { DeleteUserInteractor } from "../application/use-cases/delete-user/delete-user-interactor.js";
import { GetUserInteractor } from "../application/use-cases/get-user/get-user-interactor.js";
import { ListUsersInteractor } from "../application/use-cases/list-users/list-users-interactor.js";
import { UpdateUserInteractor } from "../application/use-cases/update-user/update-user-interactor.js";
import { UserAccessPolicy } from "../domain/policies/user-access-policy.js";
import type { ILocationGateway } from "../application/gateways/location-gateway.js";
import type { IPasswordHashGateway } from "../application/gateways/password-hash-gateway.js";
import type { IUserGateway } from "../application/gateways/user-gateway.js";
import type { IUserListGateway } from "../application/gateways/user-list-gateway.js";
import type { IUserProfileGateway } from "../application/gateways/user-profile-gateway.js";
import { DeactivateUserController } from "../interfaces/controllers/deactivate-user-controller.js";
import { DeleteUserController } from "../interfaces/controllers/delete-user-controller.js";
import { GetUserController } from "../interfaces/controllers/get-user-controller.js";
import { ListUsersController } from "../interfaces/controllers/list-users-controller.js";
import { UpdateUserController } from "../interfaces/controllers/update-user-controller.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";

export interface UserModuleDependencies {
    readonly userGateway: IUserGateway;
    readonly userProfileGateway: IUserProfileGateway;
    readonly userListGateway: IUserListGateway;
    readonly locationGateway: ILocationGateway;
    readonly passwordHasher: IPasswordHashGateway;
    readonly sessions: SessionResolver;
}

// Cableado de la consulta y administración de usuarios.
export function createUserControllers({
    userGateway,
    userProfileGateway,
    userListGateway,
    locationGateway,
    passwordHasher,
    sessions,
}: UserModuleDependencies) {
    // Círculo 1: las reglas de negocio.
    const accessPolicy = new UserAccessPolicy();

    // Círculo 2: el servicio compartido y los casos de uso.
    const accessChecker = new UserAccessChecker(userProfileGateway, accessPolicy);
    const getUser = new GetUserInteractor(accessChecker);
    const listUsers = new ListUsersInteractor(userListGateway, accessPolicy);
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
        listUsers: new ListUsersController(sessions, listUsers),
        getUser: new GetUserController(sessions, getUser),
        updateUser: new UpdateUserController(sessions, updateUser),
        deleteUser: new DeleteUserController(sessions, deleteUser),
        deactivateUser: new DeactivateUserController(sessions, deactivateUser),
    };
}
