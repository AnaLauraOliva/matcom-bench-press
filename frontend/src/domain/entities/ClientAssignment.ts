/** Efecto pedido por el cliente al solicitar una rutina. */
export type RoutineAssignmentRequestType = 'ASIGNAR' | 'REASIGNAR' | 'DESASIGNAR'

/** Solicitud pendiente de asignar una rutina concreta a un cliente. */
export type RoutineAssignmentRequest = {
  id: number
  clientId: number
  clientName: string
  routineId: number
  routineName: string
  date: string
  type: RoutineAssignmentRequestType
}

/** Pareja cliente-programa inscrita que aún no tiene una rutina asignada. */
export type PendingClientAssignment = {
  clientId: number
  clientName: string
  locationName: string
  programId: number
  programName: string
  enrollmentDate: string
}

/**
 * Inscripción de un cliente en un programa.
 *
 * La rutina se guarda como identificador: el nombre se resuelve con el listado
 * de rutinas para no duplicar datos. `routineIds` está vacío mientras la pareja
 * no tenga rutinas asignadas.
 */
export type ClientProgramEnrollment = {
  clientId: number
  clientName: string
  locationName: string
  programId: number
  programName: string
  enrollmentDate: string
  /** Estado libre de la inscripción tal como lo almacena el backend. */
  state: string
  routineIds: number[]
  /**
   * Indica que la pareja espera una nueva rutina, aunque ya tenga alguna.
   * Al asignarla, vuelve a `false`.
   */
  awaitingNewRoutine: boolean
}

/**
 * Indica si una asignación pendiente coincide con un término de búsqueda.
 *
 * Compara, sin distinguir mayúsculas, con el nombre del cliente, el de su sede
 * y el del programa. Un término vacío acepta todas.
 */
export function assignmentMatchesSearch(
  assignment: PendingClientAssignment,
  searchTerm: string,
): boolean {
  const term = searchTerm.trim().toLocaleLowerCase()

  if (!term) return true

  return `${assignment.clientName} ${assignment.locationName} ${assignment.programName}`
    .toLocaleLowerCase()
    .includes(term)
}
