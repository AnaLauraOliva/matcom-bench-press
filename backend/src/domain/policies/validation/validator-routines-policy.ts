import type { IUserActor } from "../../entities/users/user-actor.js";

export class ValidatorRoutinesPolicy {
    // El ADMIN consulta a cualquier revisor; un jefe de sala solo sus propias validaciones
    canView(actor: IUserActor, validatorId: number): boolean {
        switch (actor.role) {
            case "ADMIN":
                return true;
            case "HEAD_TRAINER":
                return actor.idUser === validatorId;
            case "TRAINER":
            case "CLIENT":
                return false;
        }
    }
}
