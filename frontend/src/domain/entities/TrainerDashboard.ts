import type { Exercise } from './Exercise'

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

/** Información resumida que necesita el panel principal del entrenador. */
export type TrainerDashboardSummary = TrainerClientSummary

/** Rutina asignada a un cliente, con lo necesario para resumir su actividad. */
export type ClientAssignedRoutine = {
  idCreator: number
  assignmentState: string
  programNames: readonly string[]
}

/** Cliente con sus rutinas asignadas, tal como las expone el backend. */
export type ClientRoutineOverview = {
  clientId: number
  routines: readonly ClientAssignedRoutine[]
}

/** Inscripción activa de un cliente en un programa que atiende el entrenador. */
export type ClientWaitingEnrollment = {
  clientId: number
  programName: string
}

/**
 * Resume la actividad de los clientes para el panel del entrenador.
 *
 * Un cliente está activo si tiene una rutina del entrenador en estado
 * `Activo`. Está a la espera si tiene una solicitud pendiente o una
 * inscripción activa en un programa del entrenador sin una rutina asignada
 * para ese programa.
 *
 * @param clients Clientes visibles con sus rutinas asignadas.
 * @param waitingEnrollments Inscripciones activas en los programas atendidos.
 * @param requestedClientIds Clientes con una solicitud de rutina pendiente.
 * @param trainerId Entrenador cuyas rutinas se consideran propias.
 */
export function summarizeClientActivity(
  clients: readonly ClientRoutineOverview[],
  waitingEnrollments: readonly ClientWaitingEnrollment[],
  requestedClientIds: readonly number[],
  trainerId: number,
): TrainerClientSummary {
  const activeClientsInRoutines = clients.filter((client) =>
    client.routines.some(
      (routine) => routine.idCreator === trainerId && routine.assignmentState === 'Activo',
    ),
  ).length

  const routinesByClient = new Map<number, readonly ClientAssignedRoutine[]>(
    clients.map((client) => [client.clientId, client.routines]),
  )
  const waitingClientIds = new Set(requestedClientIds)

  for (const enrollment of waitingEnrollments) {
    const routines = routinesByClient.get(enrollment.clientId) ?? []
    const hasRoutineForProgram = routines.some((routine) =>
      routine.programNames.includes(enrollment.programName),
    )

    if (!hasRoutineForProgram) waitingClientIds.add(enrollment.clientId)
  }

  return { activeClientsInRoutines, waitingClients: waitingClientIds.size }
}

export type { Exercise } from './Exercise'

/** Representa una rutina que puede consultarse desde el panel. */
export type TrainingRoutine = {
  id: number
  name: string
  program: string
  author: string
  status: 'Borrador' | 'Pendiente de validación' | 'Aprobada'
  updatedAt: string
}

/** Datos necesarios para construir el resumen del panel del entrenador. */
export type TrainerDashboard = {
  summary: TrainerDashboardSummary
  recentRoutines: TrainingRoutine[]
  exercises: Exercise[]
  routinesToReview: TrainingRoutine[]
}
