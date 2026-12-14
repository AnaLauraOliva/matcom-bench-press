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

/** Rutina asignada a un cliente en una inscripción. */
export type AssignedRoutine = {
  id: number
  idCreator: number
  assignmentState: string
}

/**
 * Inscripción de un cliente en un programa.
 *
 * Las rutinas se guardan sin nombre: se resuelve con el listado de rutinas para
 * no duplicar datos. `routines` solo incluye las rutinas del programa inscrito
 * y está vacío mientras la pareja no tenga ninguna asignada.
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
  routines: AssignedRoutine[]
}

/**
 * Devuelve las inscripciones activas que aún no tienen rutina en su programa.
 *
 * Es la lista de espera que el entrenador debe atender. Se deriva de las
 * inscripciones ya cargadas para no pedirlas otra vez al backend.
 */
export function pendingClientAssignments(
  enrollments: readonly ClientProgramEnrollment[],
): PendingClientAssignment[] {
  return enrollments
    .filter(
      (enrollment) => enrollment.state === 'Activo' && enrollment.routines.length === 0,
    )
    .map(({ clientId, clientName, locationName, programId, programName, enrollmentDate }) => ({
      clientId,
      clientName,
      locationName,
      programId,
      programName,
      enrollmentDate,
    }))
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
