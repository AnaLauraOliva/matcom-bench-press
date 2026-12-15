import type { TrainerProfileRepository } from '../../../application/ports/TrainerProfileRepository'
import type {
  TrainerProfile,
  UpdateTrainerProfileInput,
} from '../../../domain/entities/TrainerProfile'

/**
 * Repositorio en memoria del perfil del entrenador alineado con el seed.
 * Se activa únicamente cuando `VITE_USE_MOCK === 'true'`.
 */
export class MockTrainerProfileRepository implements TrainerProfileRepository {
  private profile: TrainerProfile = {
    idUser: 6,
    name: 'Satoru Gojo',
    email: 'gojo@demo.com',
    phone: '600000000',
    specialty: 'Fuerza e hipertrofia',
    active: true,
    registerDate: '2026-01-01',
  }

  async getProfileById(idUser: number): Promise<TrainerProfile> {
    return { ...this.profile, idUser: idUser || this.profile.idUser }
  }

  async updateProfile(
    idUser: number,
    input: UpdateTrainerProfileInput,
  ): Promise<TrainerProfile> {
    this.profile = {
      ...this.profile,
      idUser: idUser || this.profile.idUser,
      name: input.name,
      email: input.email,
      phone: input.phone,
    }

    return this.getProfileById(this.profile.idUser)
  }

  async deactivateAccount(idUser: number): Promise<void> {
    this.profile = {
      ...this.profile,
      idUser: idUser || this.profile.idUser,
      active: false,
    }
  }
}
