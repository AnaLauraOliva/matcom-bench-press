import type { TrainerClientSummary } from '../../domain/entities/TrainerDashboard'
import type { TrainingProgramSummary } from '../../domain/entities/TrainingProgram'

/** Programa que atiende el entrenador, suficiente para consultar sus clientes. */
export type AttendedProgram = Pick<TrainingProgramSummary, 'id' | 'name'>

/** Contrato del resumen de clientes que muestra el panel del entrenador. */
export interface TrainerClientSummaryRepository {
  getSummary(
    trainerId: number,
    attendedPrograms: readonly AttendedProgram[],
  ): Promise<TrainerClientSummary>
}
