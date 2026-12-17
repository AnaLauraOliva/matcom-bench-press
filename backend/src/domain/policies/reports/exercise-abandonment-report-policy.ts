import {
    CLIENT_ABANDONMENT_LIMIT,
    MAX_ABANDONMENT_LIMIT,
} from "../../entities/reports/exercise-abandonment-report.js";
import type { Role } from "../../entities/users/role.js";
import type { IUserActor } from "../../entities/users/user-actor.js";
import type { SessionAccessScope } from "../sessions/session-policy.js";

/**
 * Reglas de acceso al reporte de abandono de ejercicios.
 *
 * - ADMIN: ve todos los programas.
 * - TRAINER / HEAD_TRAINER: solo los programas que atienden (permiso de
 *   generación o validación).
 * - CLIENT: solo ve su propio top de ejercicios abandonados, limitado a 10.
 *   No puede consultar estadísticas de otros clientes ni el agregado global.
 */
export class ExerciseAbandonmentReportPolicy {
    scopeFor(actor: IUserActor): SessionAccessScope {
        switch (actor.role) {
            case "ADMIN":
                return { kind: "all" };
            case "CLIENT":
                return { kind: "client", idClient: actor.idUser };
            case "TRAINER":
                return {
                    kind: "programs",
                    idTrainer: actor.idUser,
                    includeValidation: false,
                };
            case "HEAD_TRAINER":
                return {
                    kind: "programs",
                    idTrainer: actor.idUser,
                    includeValidation: true,
                };
        }
    }

    // Tope de filas que puede pedir cada rol. El CLIENT nunca supera 10.
    maxLimitFor(role: Role): number {
        return role === "CLIENT"
            ? CLIENT_ABANDONMENT_LIMIT
            : MAX_ABANDONMENT_LIMIT;
    }
}
