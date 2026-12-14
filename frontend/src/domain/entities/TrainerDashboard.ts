import type { ClientProgramEnrollment } from './ClientAssignment'

/**
 * Resumen de actividad de los clientes de un entrenador.
 *
 * `activeClientsInRoutines` cuenta clientes con al menos una rutina creada por
 * el entrenador en estado `Activo`. `waitingClients` cuenta clientes inscritos
 * en sus programas sin rutina para ese programa, más los que tienen una
 * solicitud pendiente.
 */
export type TrainerClientSummary = {
  activeClientsInRoutines: number
  waitingClients: number
}

/**
 * Resume la actividad de los clientes a partir de las inscripciones que ya
 * carga el panel del entrenador.
 *
 * Un cliente está activo si tiene una rutina del entrenador en estado
 * `Activo`. Está a la espera si tiene una solicitud pendiente o una
 * inscripción activa en un programa del entrenador sin una rutina asignada
 * para ese programa.
 *
 * @param enrollments Inscripciones visibles con sus rutinas del programa.
 * @param requestedClientIds Clientes con una solicitud de rutina pendiente.
 * @param trainerId Entrenador cuyas rutinas se consideran propias.
 */
export function summarizeClientActivity(
  enrollments: readonly ClientProgramEnrollment[],
  requestedClientIds: readonly number[],
  trainerId: number,
): TrainerClientSummary {
  const activeClientIds = new Set(
    enrollments
      .filter((enrollment) =>
        enrollment.routines.some(
          (routine) =>
            routine.idCreator === trainerId && routine.assignmentState === 'Activo',
        ),
      )
      .map((enrollment) => enrollment.clientId),
  )

  const waitingClientIds = new Set(requestedClientIds)
  for (const enrollment of enrollments) {
    if (enrollment.state === 'Activo' && enrollment.routines.length === 0) {
      waitingClientIds.add(enrollment.clientId)
    }
  }

  return {
    activeClientsInRoutines: activeClientIds.size,
    waitingClients: waitingClientIds.size,
  }
}
