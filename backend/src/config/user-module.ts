import { UserAccessChecker } from "../application/services/user-access-checker.js";
import { DeactivateUserInteractor } from "../application/use-cases/deactivate-user/deactivate-user-interactor.js";
import { DeleteUserInteractor } from "../application/use-cases/delete-user/delete-user-interactor.js";
import { GetUserInteractor } from "../application/use-cases/get-user/get-user-interactor.js";
import { RegistrationPolicy } from "../domain/policies/registration-policy.js";
import { UserAccessPolicy } from "../domain/policies/user-access-policy.js";
import type { IUserProfileGateway } from "../application/gateways/user-profile-gateway.js";
import { DeactivateUserController } from "../interfaces/controllers/deactivate-user-controller.js";
import { DeleteUserController } from "../interfaces/controllers/delete-user-controller.js";
import { GetUserController } from "../interfaces/controllers/get-user-controller.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";

export interface UserModuleDependencies {
    readonly userProfileGateway: IUserProfileGateway;
    readonly sessions: SessionResolver;
}

// Cableado de la consulta y administración de usuarios.
export function createUserControllers({
    userProfileGateway,
    sessions,
}: UserModuleDependencies) {
    // Círculo 1: las reglas de negocio.
    const registrationPolicy = new RegistrationPolicy();
    const accessPolicy = new UserAccessPolicy(registrationPolicy);

    // Círculo 2: el servicio compartido y los casos de uso.
    const accessChecker = new UserAccessChecker(userProfileGateway, accessPolicy);
    const getUser = new GetUserInteractor(accessChecker);
    const deleteUser = new DeleteUserInteractor(accessChecker, userProfileGateway);
    const deactivateUser = new DeactivateUserInteractor(
        accessChecker,
        userProfileGateway,
    );

    // Círculo 3: los controladores.
    return {
        getUser: new GetUserController(sessions, getUser),
        deleteUser: new DeleteUserController(sessions, deleteUser),
        deactivateUser: new DeactivateUserController(sessions, deactivateUser),
    };
}
