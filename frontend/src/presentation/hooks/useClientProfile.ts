import { useCallback, useMemo, useState } from 'react'

import type { ClientRepository } from '../../application/ports/ClientRepository'
import { DeactivateAccount } from '../../application/use-cases/clients/DeactivateAccount'
import { GetClientProfile } from '../../application/use-cases/clients/GetClientProfile'
import { UpdateClientProfile } from '../../application/use-cases/clients/UpdateClientProfile'
import { GetLocations } from '../../application/use-cases/location/GetLocations'
import type {
  ClientProfile,
  UpdateClientProfileInput,
} from '../../domain/entities/ClientProfile'
import type { Location } from '../../domain/entities/Location'
import { createClientRepository } from '../../infrastructure/repositories/clients/clientRepositoryFactory'
import { createLocationRepository } from '../../infrastructure/repositories/locations/locationRepositoryFactory'

/**
 * ViewModel encargado del perfil del cliente, sedes disponibles,
 * actualización de datos y desactivación lógica de cuenta.
 */
export function useClientProfile(
  idUser: number,
  repository?: ClientRepository,
) {
  const clientRepository = useMemo(
    () => repository ?? createClientRepository(),
    [repository],
  )
  const locationRepository = useMemo(() => createLocationRepository(), [])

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
    () => new GetLocations(locationRepository),
    [locationRepository],
  )

  const [profile, setProfile] = useState<ClientProfile | null>(null)
  const [locations, setLocations] = useState<Location[]>([])
  const [isUpdating, setIsUpdating] = useState(false)
  const [isDeactivating, setIsDeactivating] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null)

  /** Carga el perfil, las inscripciones del cliente y el catálogo de sedes. */
  const loadProfile = useCallback(async () => {
    const [profileData, locationList] = await Promise.all([
      getProfileUseCase.execute(idUser),
      getLocationsUseCase.execute().catch(() => []),
    ])

    setProfile(profileData)
    setLocations(
      locationList.length > 0 ? locationList : [profileData.location],
    )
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

  /** Desactiva lógicamente la cuenta del cliente. */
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