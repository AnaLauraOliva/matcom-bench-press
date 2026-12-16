import { useEffect, useMemo, useState } from 'react'
import { Building2, Edit2, Plus, Trash2, Users } from 'lucide-react'

import {
  CreateLocation,
  DeleteLocation,
  GetManagedLocations,
  UpdateLocation,
} from '../../../application/use-cases/location/ManageLocationUseCases'
import type { ManagedLocation } from '../../../domain/entities/Location'
import { createLocationRepository } from '../../../infrastructure/repositories/locations/locationRepositoryFactory'
import ConfirmDialog from '../common/ConfirmDialog'
import ScrollArea from '../common/ScrollArea'
import SearchField from '../common/SearchField'
import SectionCard from '../common/SectionCard'
import LocationFormDialog from './LocationFormDialog'

const locationRepository = createLocationRepository()
const getManagedLocations = new GetManagedLocations(locationRepository)
const createLocation = new CreateLocation(locationRepository)
const updateLocation = new UpdateLocation(locationRepository)
const deleteLocation = new DeleteLocation(locationRepository)

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

/**
 * Sección de administración de sedes del gimnasio (`/api/locations/manage`).
 */
function ManageLocationsSection() {
  const [locations, setLocations] = useState<ManagedLocation[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingLocation, setEditingLocation] = useState<ManagedLocation | null>(
    null,
  )
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [locationToDelete, setLocationToDelete] =
    useState<ManagedLocation | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  useEffect(() => {
    let isActive = true

    getManagedLocations
      .execute()
      .then((loaded) => {
        if (!isActive) return
        setLocations(loaded)
        setLoadError(null)
      })
      .catch((error) => {
        if (!isActive) return
        setLoadError(
          describeError(error, 'No se pudo cargar el listado de sedes.'),
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [])

  const filteredLocations = useMemo(() => {
    const term = searchTerm.trim().toLocaleLowerCase('es')
    if (!term) return locations
    return locations.filter(
      (loc) =>
        loc.name.toLocaleLowerCase('es').includes(term) ||
        loc.address.toLocaleLowerCase('es').includes(term),
    )
  }, [locations, searchTerm])

  const openCreateDialog = () => {
    setEditingLocation(null)
    setFormError(null)
    setActionSuccess(null)
    setFormOpen(true)
  }

  const openEditDialog = (location: ManagedLocation) => {
    setEditingLocation(location)
    setFormError(null)
    setActionSuccess(null)
    setFormOpen(true)
  }

  const handleSaveLocation = async (input: {
    name: string
    address: string
  }) => {
    setIsSubmitting(true)
    setFormError(null)

    try {
      if (editingLocation) {
        const updated = await updateLocation.execute(
          editingLocation.idLocation,
          input,
        )
        setLocations((current) =>
          current
            .map((loc) =>
              loc.idLocation === updated.idLocation ? updated : loc,
            )
            .sort((a, b) => a.name.localeCompare(b.name, 'es')),
        )
        setActionSuccess(`Sede «${updated.name}» actualizada correctamente.`)
      } else {
        const created = await createLocation.execute(input)
        setLocations((current) =>
          [...current, created].sort((a, b) =>
            a.name.localeCompare(b.name, 'es'),
          ),
        )
        setActionSuccess(`Sede «${created.name}» creada correctamente.`)
      }
      setFormOpen(false)
    } catch (error) {
      setFormError(
        describeError(
          error,
          editingLocation
            ? 'No se pudo actualizar la sede.'
            : 'No se pudo crear la sede.',
        ),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!locationToDelete || isDeleting) return
    setIsDeleting(true)
    setDeleteError(null)

    try {
      await deleteLocation.execute(locationToDelete.idLocation)
      setLocations((current) =>
        current.filter((loc) => loc.idLocation !== locationToDelete.idLocation),
      )
      setActionSuccess(`Sede «${locationToDelete.name}» eliminada correctamente.`)
      setLocationToDelete(null)
    } catch (error) {
      setDeleteError(describeError(error, 'No se pudo eliminar la sede.'))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-5">
      <SectionCard>
        <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-[#214c48]">Sedes del gimnasio</h2>
            <p className="mt-1 text-xs text-[#91a29f]">
              {locations.length}{' '}
              {locations.length === 1 ? 'sede registrada' : 'sedes registradas'}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateDialog}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#004c4c] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#00645d]"
          >
            <Plus size={16} />
            Nueva sede
          </button>
        </div>

        <div className="mb-4">
          <SearchField
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar por nombre o dirección"
            ariaLabel="Buscar sede"
          />
        </div>

        {loadError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {loadError}
          </div>
        )}

        {actionSuccess && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"
          >
            {actionSuccess}
          </div>
        )}

        {isLoading ? (
          <p className="py-10 text-center text-sm text-[#829693]">
            Cargando sedes…
          </p>
        ) : locations.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#829693]">
            No hay sedes registradas.
          </p>
        ) : filteredLocations.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#829693]">
            No hay sedes que coincidan con la búsqueda.
          </p>
        ) : (
          <ScrollArea
            className="max-h-100 overflow-auto"
            role="region"
            aria-label="Listado de sedes"
            tabIndex={0}
          >
            <table className="w-full min-w-160 border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#e3ecea] text-xs uppercase tracking-wide text-[#7b928e]">
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Sede
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Dirección
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Clientes
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredLocations.map((loc) => {
                  const hasClients = loc.clientsCount > 0
                  return (
                    <tr
                      key={loc.idLocation}
                      className="border-b border-[#eef3f2] last:border-0"
                    >
                      <td className="px-3 py-4 font-bold text-[#214c48]">
                        <div className="flex items-center gap-2">
                          <span className="grid size-8 place-items-center rounded-lg bg-[#eaf5f3] text-[#00645d]">
                            <Building2 size={16} />
                          </span>
                          <span>{loc.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-4 text-[#52716d]">{loc.address}</td>
                      <td className="px-3 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f7f6] px-2.5 py-1 text-xs font-semibold text-[#00645d]">
                          <Users size={13} />
                          {loc.clientsCount}{' '}
                          {loc.clientsCount === 1 ? 'cliente' : 'clientes'}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditDialog(loc)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                          >
                            <Edit2 size={14} />
                            Editar
                          </button>
                          <button
                            type="button"
                            disabled={hasClients}
                            title={
                              hasClients
                                ? 'No se puede eliminar una sede que tiene clientes asociados'
                                : undefined
                            }
                            onClick={() => {
                              setDeleteError(null)
                              setLocationToDelete(loc)
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 transition hover:text-rose-700 disabled:cursor-not-allowed disabled:text-[#b3c1bf]"
                          >
                            <Trash2 size={14} />
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </ScrollArea>
        )}
      </SectionCard>

      {formOpen && (
        <LocationFormDialog
          location={editingLocation}
          isSubmitting={isSubmitting}
          errorMessage={formError}
          onSave={handleSaveLocation}
          onClose={() => setFormOpen(false)}
        />
      )}

      {locationToDelete && (
        <ConfirmDialog
          title="Eliminar sede"
          message={`¿Deseas eliminar la sede «${locationToDelete.name}»? Esta acción eliminará permanentemente la sede del sistema.`}
          confirmLabel="Eliminar sede"
          confirmTone="danger"
          errorMessage={deleteError}
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => setLocationToDelete(null)}
        />
      )}
    </div>
  )
}

export default ManageLocationsSection