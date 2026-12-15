import type { RoutineAssignmentRequest } from '../../../../domain/entities/ClientAssignment'
import type { RoutineSummary } from '../../../../domain/entities/Routine'

/** Solicitud de rutina con la sede, el programa y la rutina ya resueltos. */
export type RoutineRequestRow = RoutineAssignmentRequest & {
  programId: number
  programName: string
  locationName: string
  routine: RoutineSummary | null
}
