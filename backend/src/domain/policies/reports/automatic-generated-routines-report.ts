import type { IUserActor } from "../../entities/users/user-actor.js";

export interface ITrainerViewPermissionFacts {
    // El entrenador tiene permiso de generación en el programa de entrenamiento
    readonly hasGenerationPermission: boolean;
    // El entrenador tiene permiso de validación en el programa de entrenamiento
    readonly hasValidationPermission: boolean;
}

// Reporte interno de las rutinas generadas automáticamente en un programa.
//
// Acceso:
// - ADMIN: cualquier programa.
// - TRAINER / HEAD_TRAINER: solo programas donde tengan permiso de generación
//   o de validación (los mismos permisos que habilitan crear o aprobar rutinas).
// - CLIENT: sin acceso. El cliente consume sus rutinas asignadas, no el reporte
//   de generación del programa; si lo intenta, el caso de uso responde 403
//   AUTOMATIC_ROUTINE_REPORT_ACCESS_DENIED.
//   No tiene sentido que el cliente tenga permiso a ver este reporte ya que no
//   responde a una necesidad del cliente (el cliente solo hace la rutina, inde-
//   pendientemente de cómo fue creada), además de que revelaría información del
//   personal y del negocio que no tiene por qué conocer.
//
// Cómo permitir que un cliente consulte este reporte (si el requisito cambiara):
// 1. Añadir un caso "CLIENT" en canView que devuelva true.
// 2. Definir el alcance: lo recomendable es que el caso de uso compruebe que el
//    cliente está inscrito en el programa (o que tiene una rutina asignada de
//    ese programa) y devuelva solo ese programa, en vez de abrir el reporte
//    completo. Otra opción más limpia es crear un reporte/endpoint aparte para
//    clientes que liste únicamente sus rutinas asignadas.
// 3. Actualizar la documentación OpenAPI y las pruebas de permisos.
export class AutomaticGeneratedRoutinesReportPolicy {
    canView(actor: IUserActor, facts: ITrainerViewPermissionFacts): boolean {
        switch (actor.role) {
            case "ADMIN":
                return true;
            case "CLIENT":
                return false;
            case "TRAINER":
            case "HEAD_TRAINER":
                return (
                    facts.hasGenerationPermission ||
                    facts.hasValidationPermission
                );
            default:
                return false;
        }
    }
}
