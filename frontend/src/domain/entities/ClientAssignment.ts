/** Pareja cliente-programa inscrita que aún no tiene una rutina asignada. */
export type PendingClientAssignment = {
  clientId: number
  clientName: string
  programId: number
  programName: string
  enrollmentDate: string
}

/**
 * Indica si una asignación pendiente coincide con un término de búsqueda.
 *
 * Compara, sin distinguir mayúsculas, con el nombre del cliente y el del
 * programa. Un término vacío acepta todas.
 */
export function assignmentMatchesSearch(
  assignment: PendingClientAssignment,
  searchTerm: string,
): boolean {
  const term = searchTerm.trim().toLocaleLowerCase()

  if (!term) return true

  return `${assignment.clientName} ${assignment.programName}`.toLocaleLowerCase().includes(term)
}
