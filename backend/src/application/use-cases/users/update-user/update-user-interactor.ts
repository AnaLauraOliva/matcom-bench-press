import type { ILocationGateway } from "../../../gateways/locations/location-gateway.js";
import type { IPasswordHashGateway } from "../../../gateways/auth/password-hash-gateway.js";
import type { IUserGateway } from "../../../gateways/users/user-gateway.js";
import type { IUserProfileGateway } from "../../../gateways/users/user-profile-gateway.js";
import type { Role } from "../../../../domain/entities/users/role.js";
import type { IUserChanges } from "../../../../domain/entities/users/user.js";
import {
    EmailAlreadyExistsError,
    InvalidLocationError,
    InvalidUserDataError,
    PhoneAlreadyExistsError,
    UserNotFoundError,
} from "../../../errors/shared/application-errors.js";
import { toUserDetailsResponse } from "../../../models/users/user-details-response.js";
import type { UserAccessChecker } from "../../../services/users/user-access-checker.js";
import type {
    IUpdateUserData,
    IUpdateUserInputBoundary,
    IUpdateUserOutputBoundary,
    IUpdateUserRequest,
} from "./update-user-boundaries.js";

export class UpdateUserInteractor implements IUpdateUserInputBoundary {
    constructor(
        private readonly accessChecker: UserAccessChecker,
        private readonly users: IUserGateway,
        private readonly profiles: IUserProfileGateway,
        private readonly locations: ILocationGateway,
        private readonly passwordHasher: IPasswordHashGateway,
    ) {}

    async execute(
        { actor, targetUserId, changes }: IUpdateUserRequest,
        output: IUpdateUserOutputBoundary,
    ): Promise<void> {
        // La misma comprobación de acceso que consultar, desactivar o eliminar:
        // el propio perfil o un rol que la política de registro permita gestionar.
        // Al exigir sesión en el controlador, el actor nunca es anónimo.
        const access = await this.accessChecker.check(actor, targetUserId);
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }

        const problems = this.validateRoleFields(access.profile.role, changes);
        if (problems.length > 0) {
            output.presentFailure(new InvalidUserDataError(problems));
            return;
        }

        if (
            access.profile.role === "CLIENT" &&
            changes.idLocation !== undefined &&
            !(await this.locations.existsById(changes.idLocation))
        ) {
            output.presentFailure(new InvalidLocationError());
            return;
        }

        const { password, ...rest } = changes;
        const passwordHash =
            password === undefined
                ? undefined
                : await this.passwordHasher.hash(password);
        const update: IUserChanges =
            passwordHash === undefined
                ? rest
                : { ...rest, passwordHash };

        try {
            const updated = await this.users.updateById(targetUserId, update);
            if (!updated) {
                output.presentFailure(new UserNotFoundError());
                return;
            }
        } catch (error) {
            if (
                error instanceof EmailAlreadyExistsError ||
                error instanceof PhoneAlreadyExistsError
            ) {
                output.presentFailure(error);
                return;
            }
            throw error;
        }

        // Se vuelve a leer la ficha para devolver la sede actualizada (si cambió)
        // y no solo los campos que se acaban de escribir.
        const profile = await this.profiles.findProfileById(targetUserId);
        if (!profile) {
            output.presentFailure(new UserNotFoundError());
            return;
        }

        output.presentSuccess({ user: toUserDetailsResponse(profile) });
    }

    // Los campos de cliente y de entrenador no se mezclan. El rol actual del
    // usuario objetivo decide cuáles son válidos.
    private validateRoleFields(
        role: Role,
        changes: IUpdateUserData,
    ): string[] {
        const problems: string[] = [];
        const hasClientFields =
            changes.age !== undefined ||
            changes.gender !== undefined ||
            changes.idLocation !== undefined;

        if (role !== "CLIENT" && hasClientFields) {
            problems.push(
                "Solo los clientes pueden tener edad, género o sede.",
            );
        }

        if (
            role !== "TRAINER" &&
            role !== "HEAD_TRAINER" &&
            changes.specialty !== undefined
        ) {
            problems.push("Solo los entrenadores pueden tener especialidad.");
        }

        return problems;
    }
}
