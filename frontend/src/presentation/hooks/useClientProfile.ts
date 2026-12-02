import { useCallback, useMemo, useState } from 'react'

import type { ClientRepository } from '../../application/ports/ClientRepository'
import { DeactivateAccount } from '../../application/use-cases/client/DeactivateAccount'
import { GetClientProfile } from '../../application/use-cases/client/GetClientProfile'
import { UpdateClientProfile } from '../../application/use-cases/client/UpdateClientProfile'
import { GetLocations } from '../../application/use-cases/location/GetLocations'
import type {
  ClientProfile,
  UpdateClientProfileInput,
} from '../../domain/entities/ClientProfile'
import type { Location } from '../../domain/entities/Location'
import { HttpLocationRepository } from '../../infrastructure/repositories/HttpLocationRepository'
import { createClientRepository } from '../../infrastructure/repositories/clientRepositoryFactory'

const FALLBACK_LOCATIONS: Location[] = [
  { idLocation: 1, name: 'Sede Vedado' },
  { idLocation: 2, name: 'Sede Playa' },
  { idLocation: 3, name: 'Sede Centro Habana' },
]

/**
 * ViewModel encargado del estado y operaciones del perfil del cliente.
 * Desacopla la vista `ClientProfileSection` de los casos de uso e infraestructura.
 */
export function useClientProfile(
  idUser: number,
  repository?: ClientRepository,
) {
  const clientRepository = useMemo(
    () => repository ?? createClientRepository(),
    [repository],
  )

  const getProfileUseCase = useMemo(
    () => new GetClientProfile(clientRepository),
    [clientRepository],
  )
  const updateProfileUseCase = useMemo(
    () => new UpdateClientProfile(clientRepository),
    [clientRepository],
  )
  const deactivateAccountUseCase = useMemo(
    () => new DeactivateAccount(clientRepository),
    [clientRepository],
  )
  const getLocationsUseCase = useMemo(
    () => new GetLocations(new HttpLocationRepository()),
    [],
  )

  const [profile, setProfile] = useState<ClientProfile | null>(null)
  const [locations, setLocations] = useState<Location[]>(FALLBACK_LOCATIONS)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isDeactivating, setIsDeactivating] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null)

  /** Carga el perfil del cliente y el catálogo de sedes disponibles. */
  const loadProfile = useCallback(async () => {
    const profileData = await getProfileUseCase.execute(idUser)
    setProfile(profileData)

    if (import.meta.env.VITE_USE_MOCK === 'false') {
      try {
        const remoteLocations = await getLocationsUseCase.execute()
        if (remoteLocations.length > 0) {
          setLocations(remoteLocations)
        }
      } catch {
        // Conserva la sede actual del perfil si falla el catálogo auxiliar.
        setLocations([profileData.location])
      }
    }

    return profileData
  }, [getLocationsUseCase, getProfileUseCase, idUser])

  /** Actualiza los datos editables del cliente. */
  const updateProfile = useCallback(
    async (input: UpdateClientProfileInput) => {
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

  /** Desactiva de forma lógica la cuenta del cliente. */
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
    locations,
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