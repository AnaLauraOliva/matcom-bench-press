import type { Role } from "../../entities/users/role.js";

// Tabla de permisos sobre quién puede registrar a quién.
//
// ANONYMOUS es un usuario que no ha iniciado sesión (autoregistro público).
// Solo el ADMIN puede crear usuarios desde una sesión: los TRAINER y
// HEAD_TRAINER no crean cuentas, únicamente gestionan las que ya existen.
const CAN_REGISTER: Readonly<Record<Role | "ANONYMOUS", readonly Role[]>> = {
    ANONYMOUS: ["CLIENT"],
    CLIENT: [],
    TRAINER: [],
    HEAD_TRAINER: [],
    ADMIN: ["CLIENT", "TRAINER", "HEAD_TRAINER", "ADMIN"],
};

export class RegistrationPolicy {
    canRegister(actor: Role | null, objective: Role): boolean {
        const who = actor ?? "ANONYMOUS";
        return CAN_REGISTER[who].includes(objective);
    }
}
