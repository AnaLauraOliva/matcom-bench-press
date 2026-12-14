import type {
  TrainerProfile,
  UpdateTrainerProfileInput,
} from '../../domain/entities/TrainerProfile'

/** Puerto de consultas del perfil del entrenador. */
export interface TrainerProfileQueryRepository {
  /** Obtiene los datos personales y la especialidad del entrenador. */
  getProfileById(idUser: number): Promise<TrainerProfile>
}

/** Puerto de comandos del perfil del entrenador. */
export interface TrainerProfileCommandRepository {
  /** Actualiza los datos editables del perfil del entrenador. */
  updateProfile(
    idUser: number,
    input: UpdateTrainerProfileInput,
  ): Promise<TrainerProfile>

  /** Desactiva de forma lógica la cuenta del entrenador. */
  deactivateAccount(idUser: number): Promise<void>
}

/** Contrato unificado del repositorio de perfil del entrenador. */
export interface TrainerProfileRepository
  extends TrainerProfileQueryRepository,
    TrainerProfileCommandRepository {}
