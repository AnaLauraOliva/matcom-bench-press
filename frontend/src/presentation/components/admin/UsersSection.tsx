import { useEffect, useMemo, useState } from 'react'
import { UserPlus } from 'lucide-react'

import { CreateAdminUser } from '../../../application/use-cases/admin/CreateAdminUser'
import { DeleteAdminUser } from '../../../application/use-cases/admin/DeleteAdminUser'
import { DeactivateAdminUser } from '../../../application/use-cases/admin/DeactivateAdminUser'
import { GetAdminUsers } from '../../../application/use-cases/admin/GetAdminUsers'
import { GetLocations } from '../../../application/use-cases/location/GetLocations'
import type {
  AdminUser,
  CreateAdminUserInput,
  ManagedUserRole,
} from '../../../domain/entities/AdminUser'
import type { Location } from '../../../domain/entities/Location'
import { createAdminUserRepository } from '../../../infrastructure/repositories/admin/adminUserRepositoryFactory'
import { createLocationRepository } from '../../../infrastructure/repositories/locations/locationRepositoryFactory'
import ConfirmDialog from '../common/ConfirmDialog'
import CustomSelect from '../common/CustomSelect'
import ScrollArea from '../common/ScrollArea'
import SectionCard from '../common/SectionCard'
import CreateUserDialog from './CreateUserDialog'

const repository = createAdminUserRepository()
const locationRepository = createLocationRepository()
const getAdminUsers = new GetAdminUsers(repository)
const createAdminUser = new CreateAdminUser(repository)
const deleteAdminUser = new DeleteAdminUser(repository)
const deactivateAdminUser = new DeactivateAdminUser(repository)
const getLocations = new GetLocations(locationRepository)

const ROLE_LABELS: Record<ManagedUserRole, string> = {
  ADMIN: 'Administrador',
  CLIENT: 'Cliente',
  TRAINER: 'Entrenador',
  HEAD_TRAINER: 'Jefe de sala',
}

const ROLE_OPTIONS = [
  { value: 'ALL', label: 'Todos los roles' },
  { value: 'ADMIN', label: 'Administradores' },
  { value: 'CLIENT', label: 'Clientes' },
  { value: 'TRAINER', label: 'Entrenadores' },
  { value: 'HEAD_TRAINER', label: 'Jefes de sala' },
]

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Todos los estados' },
  { value: 'active', label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' },
]

type ActionType = 'delete' | 'deactivate'

type PendingAction = {
  user: AdminUser
  type: ActionType
}

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

/**
 * Lista de usuarios gestionables del panel de administración.
 *
 * Permite buscar y filtrar, crear nuevas cuentas de cualquier rol, desactivar
 * cuentas y eliminarlas. La propia cuenta se muestra bloqueada para que el
 * administrador no se deje sin acceso.
 */
function UsersSection({ currentUserId }: { currentUserId: number }) {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [pending, setPending] = useState<PendingAction | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  const [createOpen, setCreateOpen] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [locations, setLocations] = useState<Location[]>([])
  const [isLoadingLocations, setIsLoadingLocations] = useState(false)
  const [locationsError, setLocationsError] = useState<string | null>(null)

  useEffect(() => {
    let isActive = true

    getAdminUsers
      .execute()
      .then((loaded) => {
        if (!isActive) return
        setUsers(loaded)
        setLoadError(null)
      })
      .catch((error) => {
        if (!isActive) return
        setLoadError(
          describeError(error, 'No se pudo cargar la lista de usuarios.'),
        )
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [])

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('es')

    return users.filter((user) => {
      if (roleFilter !== 'ALL' && user.role !== roleFilter) return false
      if (statusFilter === 'active' && !user.active) return false
      if (statusFilter === 'inactive' && user.active) return false
      if (term.length === 0) return true

      return [user.name, user.email, user.phone, user.detail ?? '']
        .some((value) => value.toLocaleLowerCase('es').includes(term))
    })
  }, [users, search, roleFilter, statusFilter])

  function openCreateDialog() {
    setCreateError(null)
    setActionSuccess(null)
    setCreateOpen(true)

    if (locations.length === 0 && !isLoadingLocations) {
      setIsLoadingLocations(true)
      setLocationsError(null)
      getLocations
        .execute()
        .then((loaded) => {
          setLocations(loaded)
        })
        .catch((error) => {
          setLocationsError(
            describeError(error, 'No se pudieron cargar las sedes.'),
          )
        })
        .finally(() => {
          setIsLoadingLocations(false)
        })
    }
  }

  async function handleCreateUser(input: CreateAdminUserInput) {
    if (isCreating) return
    setIsCreating(true)
    setCreateError(null)

    try {
      const created = await createAdminUser.execute(input)
      setUsers((current) =>
        [...current, created].sort((left, right) =>
          left.name.localeCompare(right.name, 'es'),
        ),
      )
      setCreateOpen(false)
      setActionSuccess(`Usuario «${created.name}» creado correctamente.`)
    } catch (error) {
      setCreateError(describeError(error, 'No se pudo crear el usuario.'))
    } finally {
      setIsCreating(false)
    }
  }

  async function confirmAction() {
    if (!pending || isBusy) return

    setIsBusy(true)
    setActionError(null)
    setActionSuccess(null)

    const { user, type } = pending

    try {
      if (type === 'delete') {
        await deleteAdminUser.execute(user.idUser)
        setUsers((current) =>
          current.filter((item) => item.idUser !== user.idUser),
        )
      } else {
        await deactivateAdminUser.execute(user.idUser)
        setUsers((current) =>
          current.map((item) =>
            item.idUser === user.idUser ? { ...item, active: false } : item,
          ),
        )
      }

      setPending(null)
    } catch (error) {
      setActionError(
        describeError(
          error,
          type === 'delete'
            ? 'No se pudo eliminar el usuario.'
            : 'No se pudo desactivar el usuario.',
        ),
      )
    } finally {
      setIsBusy(false)
    }
  }

  function cancelAction() {
    setPending(null)
    setActionError(null)
  }

  const confirmationMessage = pending
    ? pending.type === 'delete'
      ? `¿Eliminar la cuenta de ${pending.user.name}? Se anonimizarán sus datos y conservará su identificador para el historial.`
      : `¿Desactivar la cuenta de ${pending.user.name}? No podrá iniciar sesión, pero sus datos se conservarán.`
    : ''

  return (
    <div className="space-y-5">
      <SectionCard>
        <div className="mb-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] lg:items-end">
          <div>
            <label
              htmlFor="admin-user-search"
              className="mb-2 block text-xs font-semibold text-[#52716d]"
            >
              Buscar usuario
            </label>
            <input
              id="admin-user-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nombre, email o teléfono"
              className="w-full rounded-lg border border-[#dce8e7] bg-white px-3 py-2.5 text-sm text-[#315652] outline-none transition placeholder:text-[#9aaba8] focus:border-[#00a699]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-xs font-semibold text-[#52716d]">
                Rol
              </span>
              <CustomSelect
                ariaLabel="Filtrar usuarios por rol"
                value={roleFilter}
                options={ROLE_OPTIONS}
                placeholder="Todos los roles"
                onChange={setRoleFilter}
              />
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-[#52716d]">
                Estado
              </span>
              <CustomSelect
                ariaLabel="Filtrar usuarios por estado"
                value={statusFilter}
                options={STATUS_OPTIONS}
                placeholder="Todos los estados"
                onChange={setStatusFilter}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateDialog}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#004c4c] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#00645d]"
          >
            <UserPlus size={16} />
            Nuevo usuario
          </button>
        </div>

        {loadError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {loadError}
          </div>
        )}

        {actionError && !pending && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {actionError}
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
            Cargando usuarios…
          </p>
        ) : users.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#829693]">
            No hay usuarios disponibles.
          </p>
        ) : filteredUsers.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#829693]">
            No hay usuarios que coincidan con los filtros.
          </p>
        ) : (
          <ScrollArea
            className="max-h-100 overflow-auto"
            role="region"
            aria-label="Listado de usuarios"
            tabIndex={0}
          >
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#e3ecea] text-xs uppercase tracking-wide text-[#7b928e]">
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Usuario
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Rol
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Contacto
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Estado
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const isSelf = user.idUser === currentUserId

                  return (
                    <tr
                      key={user.idUser}
                      className="border-b border-[#eef3f2] last:border-0"
                    >
                      <td className="px-3 py-4">
                        <p className="font-bold text-[#214c48]">{user.name}</p>
                        <p className="text-xs text-[#7b928e]">
                          {user.detail ? `${user.detail} · ` : ''}Desde{' '}
                          {user.registerDate}
                        </p>
                      </td>
                      <td className="px-3 py-4 text-[#52716d]">
                        {ROLE_LABELS[user.role]}
                      </td>
                      <td className="px-3 py-4">
                        <p className="text-[#315652]">{user.email || '—'}</p>
                        <p className="text-xs text-[#7b928e]">
                          {user.phone || '—'}
                        </p>
                      </td>
                      <td className="px-3 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                            user.active
                              ? 'bg-[#eaf5f3] text-[#00796d]'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {user.active ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isSelf || isBusy || !user.active}
                            title={
                              isSelf
                                ? 'No puedes desactivar tu propia cuenta'
                                : undefined
                            }
                            onClick={() =>
                              setPending({ user, type: 'deactivate' })
                            }
                            className="rounded-lg border border-[#dce8e7] px-3 py-2 text-xs font-bold text-[#52716d] transition hover:bg-[#f4f8f7] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Desactivar
                          </button>
                          <button
                            type="button"
                            disabled={isSelf || isBusy}
                            title={
                              isSelf
                                ? 'No puedes eliminar tu propia cuenta'
                                : undefined
                            }
                            onClick={() => setPending({ user, type: 'delete' })}
                            className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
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

      {createOpen && (
        <CreateUserDialog
          locations={locations}
          isLoadingLocations={isLoadingLocations}
          locationsError={locationsError}
          isSubmitting={isCreating}
          errorMessage={createError}
          onCreate={handleCreateUser}
          onClose={() => {
            setCreateOpen(false)
            setCreateError(null)
          }}
        />
      )}

      {pending && (
        <ConfirmDialog
          title={
            pending.type === 'delete'
              ? 'Eliminar usuario'
              : 'Desactivar usuario'
          }
          message={confirmationMessage}
          confirmLabel={pending.type === 'delete' ? 'Eliminar' : 'Desactivar'}
          confirmTone="danger"
          errorMessage={actionError}
          onConfirm={confirmAction}
          onCancel={cancelAction}
        />
      )}
    </div>
  )
}

export default UsersSection