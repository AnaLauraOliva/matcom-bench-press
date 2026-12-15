import axios from 'axios'

import apiClient from '../../http/apiClient'
import type { TrainerProfileRepository } from '../../../application/ports/TrainerProfileRepository'
import type {
  TrainerProfile,
  UpdateTrainerProfileInput,
} from '../../../domain/entities/TrainerProfile'

type ApiTrainerUserDetails = {
  idUser: number
  name: string
  email: string
  phone: string
  role: 'TRAINER' | 'HEAD_TRAINER'
  specialty: string
  active: boolean
  registerDate: string
}

function extractApiError(error: unknown, fallback: string): Error {
  if (axios.isAxiosError(error)) {
    const apiMessage = (
      error.response?.data as { error?: { message?: string } } | undefined
    )?.error?.message
    if (apiMessage) return new Error(apiMessage)
  }
  return error instanceof Error ? error : new Error(fallback)
}

function mapTrainerProfile(user: ApiTrainerUserDetails): TrainerProfile {
  return {
    idUser: user.idUser,
    name: user.name,
    email: user.email,
    phone: user.phone,
    specialty: user.specialty,
    active: user.active,
    registerDate: user.registerDate.slice(0, 10),
  }
}

/** Adaptador HTTP del perfil del entrenador conectado al backend real. */
export class HttpTrainerProfileRepository implements TrainerProfileRepository {
  async getProfileById(idUser: number): Promise<TrainerProfile> {
    try {
      const response = await apiClient.get<{ user: ApiTrainerUserDetails }>(
        `/users/${idUser}`,
      )
      return mapTrainerProfile(response.data.user)
    } catch (error) {
      throw extractApiError(error, 'No se pudo obtener el perfil del entrenador.')
    }
  }

  async updateProfile(
    idUser: number,
    input: UpdateTrainerProfileInput,
  ): Promise<TrainerProfile> {
    try {
      const response = await apiClient.patch<{ user: ApiTrainerUserDetails }>(
        `/users/${idUser}`,
        {
          name: input.name,
          email: input.email,
          phone: input.phone,
          ...(input.password ? { password: input.password } : {}),
        },
      )
      return mapTrainerProfile(response.data.user)
    } catch (error) {
      throw extractApiError(error, 'No se pudo actualizar el perfil.')
    }
  }

  async deactivateAccount(idUser: number): Promise<void> {
    try {
      await apiClient.patch(`/users/${idUser}/deactivate`)
    } catch (error) {
      throw extractApiError(error, 'No se pudo desactivar la cuenta.')
    }
  }
}
