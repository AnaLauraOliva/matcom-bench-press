import { useCallback, useMemo, useState } from 'react'

import type { TrainerProfileRepository } from '../../application/ports/TrainerProfileRepository'
import { DeactivateTrainerAccount } from '../../application/use-cases/trainer/DeactivateTrainerAccount'
import { GetTrainerProfile } from '../../application/use-cases/trainer/GetTrainerProfile'
import { UpdateTrainerProfile } from '../../application/use-cases/trainer/UpdateTrainerProfile'
import type {
  TrainerProfile,
  UpdateTrainerProfileInput,
} from '../../domain/entities/TrainerProfile'
import { createTrainerProfileRepository } from '../../infrastructure/repositories/trainer/trainerProfileRepositoryFactory'

/**
 * ViewModel del perfil del entrenador: consulta, actualización de datos
 * y desactivación lógica de la cuenta.
 */
export function useTrainerProfile(
  idUser: number,
  repository?: TrainerProfileRepository,
) {
  const trainerRepository = useMemo(
    () => repository ?? createTrainerProfileRepository(),
    [repository],
  )

  const getProfileUseCase = useMemo(
    () => new GetTrainerProfile(trainerRepository),
    [trainerRepository],
  )
  const updateProfileUseCase = useMemo(
    () => new UpdateTrainerProfile(trainerRepository),
    [trainerRepository],
  )
  const deactivateAccountUseCase = useMemo(
    () => new DeactivateTrainerAccount(trainerRepository),
    [trainerRepository],
  )

  const [profile, setProfile] = useState<TrainerProfile | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isDeactivating, setIsDeactivating] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null)

  /** Carga el perfil del entrenador autenticado. */
  const loadProfile = useCallback(async () => {
    const profileData = await getProfileUseCase.execute(idUser)
    setProfile(profileData)
    return profileData
  }, [getProfileUseCase, idUser])

  /** Actualiza los datos editables del entrenador. */
  const updateProfile = useCallback(
    async (input: UpdateTrainerProfileInput) => {
      setIsUpdating(true)
      setProfileError(null)
      setProfileSuccess(null)

      try {
        const updated = await updateProfileUseCase.execute(idUser, input)
        setProfile(updated)
        setProfileSuccess('Tu perfil se actualizó correctamente.')
        return updated
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'No se pudo actualizar tu perfil.'
        setProfileError(message)
        throw error
      } finally {
        setIsUpdating(false)
      }
    },
    [idUser, updateProfileUseCase],
  )

  /** Desactiva lógicamente la cuenta del entrenador. */
  const deactivateAccount = useCallback(async () => {
    setIsDeactivating(true)
    setProfileError(null)

    try {
      await deactivateAccountUseCase.execute(idUser)
      setProfile((current) =>
        current ? { ...current, active: false } : current,
      )
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo desactivar la cuenta.'
      setProfileError(message)
      throw error
    } finally {
      setIsDeactivating(false)
    }
  }, [deactivateAccountUseCase, idUser])

  const clearFeedback = useCallback(() => {
    setProfileError(null)
    setProfileSuccess(null)
  }, [])

  return {
    profile,
    isUpdating,
    isDeactivating,
    profileError,
    profileSuccess,
    loadProfile,
    updateProfile,
    deactivateAccount,
    clearFeedback,
  }
}
