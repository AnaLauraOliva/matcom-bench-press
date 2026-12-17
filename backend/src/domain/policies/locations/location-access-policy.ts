import type { Role } from "../../entities/users/role.js"

// Tabla de permisos de manejo (create, update, delete) y de observación (read)

const MANAGE_LOCATION: Readonly <Record<Role,boolean>> = {
    CLIENT: false,
    TRAINER: false,
    HEAD_TRAINER: false,
    ADMIN: true
}
const VIEW_LOCATION: Readonly <Record<Role, boolean>> = {
    CLIENT: true,
    TRAINER: true,
    HEAD_TRAINER: true,
    ADMIN: true
}

export class LocationAccessPolicy {
    // Permiso para ver todos los datos de la sede,
    // crear, actualizar y eliminar una sede.
    // Por motivos de seguridad si una sede tiene clientes, no se
    // puede borrar.
    canManage(actor: Role): boolean {
        return MANAGE_LOCATION[actor];
    }
    canView(actor: Role): boolean {
        return VIEW_LOCATION[actor];
    }
}

// A futuro: implementar modificación de usuarios siguiendo la misma política de registro, lo que sin ANONYMOUS