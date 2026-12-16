import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Eye, EyeOff, X } from 'lucide-react'

import type {
  CreateAdminUserInput,
  ManagedUserRole,
} from '../../../domain/entities/AdminUser'
import type { ClientGender } from '../../../domain/entities/ClientProfile'
import type { Location } from '../../../domain/entities/Location'
import CustomSelect from '../common/CustomSelect'
import NumberField from '../common/NumberField'
import ScrollArea from '../common/ScrollArea'

type CreateUserDialogProps = {
  locations: Location[]
  isLoadingLocations: boolean
  locationsError: string | null
  isSubmitting: boolean
  errorMessage: string | null
  onCreate: (input: CreateAdminUserInput) => Promise<void>
  onClose: () => void
}

const ROLE_OPTIONS = [
  { value: 'TRAINER', label: 'Entrenador' },
  { value: 'HEAD_TRAINER', label: 'Jefe de sala' },
  { value: 'CLIENT', label: 'Cliente' },
  { value: 'ADMIN', label: 'Administrador' },
]

const GENDER_OPTIONS = [
  { value: 'FEMENINO', label: 'Femenino' },
  { value: 'MASCULINO', label: 'Masculino' },
  { value: 'OTRO', label: 'Otro' },
]

/**
 * Modal de creación de cuentas desde el panel de administración.
 *
 * Muestra únicamente los campos exigidos por `POST /api/auth/register` para
 * el rol elegido (`specialty` para entrenadores, `age`/`gender`/`idLocation`
 * para clientes, y solo datos base para administradores).
 */
function CreateUserDialog({
  locations,
  isLoadingLocations,
  locationsError,
  isSubmitting,
  errorMessage,
  onCreate,
  onClose,
}: CreateUserDialogProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [role, setRole] = useState<ManagedUserRole>('TRAINER')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Campos de entrenador / jefe de sala
  const [specialty, setSpecialty] = useState('')

  // Campos de cliente
  const [age, setAge] = useState('25')
  const [gender, setGender] = useState<ClientGender | ''>('')
  const [idLocation, setIdLocation] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLocalError(null)

    if (role === 'CLIENT') {
      if (!gender) {
        setLocalError('Selecciona una opción de género.')
        return
      }
      if (!idLocation) {
        setLocalError('Selecciona una sede del gimnasio.')
        return
      }
      await onCreate({
        name,
        email,
        phone,
        password,
        role: 'CLIENT',
        age: Number(age),
        gender,
        idLocation: Number(idLocation),
      })
      return
    }

    if (role === 'TRAINER' || role === 'HEAD_TRAINER') {
      await onCreate({
        name,
        email,
        phone,
        password,
        role,
        specialty,
      })
      return
    }

    await onCreate({
      name,
      email,
      phone,
      password,
      role: 'ADMIN',
    })
  }

  const visibleError = localError ?? errorMessage

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      className="m-auto max-h-[90vh] w-[calc(100vw-2rem)] max-w-lg overflow-hidden rounded-2xl bg-white p-0 shadow-xl backdrop:bg-black/40"
    >
      <ScrollArea className="max-h-[90vh] overflow-y-auto p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-[#214c48]">
              Crear usuario
            </h2>
            <p className="mt-1 text-xs text-[#7b928e]">
              Registra una cuenta nueva seleccionando su rol en el gimnasio.
            </p>
          </div>

          <button
            type="button"
            onClick={close}
            aria-label="Cerrar creación de usuario"
            className="rounded-lg p-2 text-[#718783] transition hover:bg-[#f0f5f4]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="text-xs font-semibold text-[#52716d]">
            <span className="mb-2 block">Rol de la cuenta</span>
            <CustomSelect
              ariaLabel="Rol del nuevo usuario"
              value={role}
              options={ROLE_OPTIONS}
              placeholder="Selecciona un rol"
              onChange={(value) => {
                setRole(value as ManagedUserRole)
                setLocalError(null)
              }}
            />
          </div>

          <label className="block text-xs font-semibold text-[#52716d]">
            Nombre completo
            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Ana Pérez"
              className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#52716d]">
              Correo electrónico
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="usuario@gym.test"
                className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
              />
            </label>

            <label className="block text-xs font-semibold text-[#52716d]">
              Teléfono
              <input
                type="tel"
                required
                maxLength={30}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="55501010"
                className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-[#52716d]">
            Contraseña
            <span className="relative mt-2 flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Entre 8 y 72 caracteres"
                className="w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] py-2.5 pl-3 pr-11 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
              />
              <button
                type="button"
                aria-label={
                  showPassword ? 'Ocultar contraseña' : 'Ver contraseña'
                }
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-2 rounded-lg p-1.5 text-[#78908d] hover:bg-[#e8f4f2] hover:text-[#004c4c]"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>

          {(role === 'TRAINER' || role === 'HEAD_TRAINER') && (
            <label className="block text-xs font-semibold text-[#52716d]">
              Especialidad
              <input
                type="text"
                required
                maxLength={100}
                value={specialty}
                onChange={(event) => setSpecialty(event.target.value)}
                placeholder="Ej. Fuerza e hipertrofia"
                className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
              />
            </label>
          )}

          {role === 'CLIENT' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-[#52716d]">
                  <span className="mb-2 block">Edad</span>
                  <NumberField
                    name="age"
                    value={age}
                    min={1}
                    max={120}
                    onChange={setAge}
                  />
                </label>

                <div className="text-xs font-semibold text-[#52716d]">
                  <span className="mb-2 block">Género</span>
                  <CustomSelect
                    ariaLabel="Género del nuevo usuario"
                    value={gender}
                    options={GENDER_OPTIONS}
                    placeholder="Selecciona una opción"
                    onChange={(value) => setGender(value as ClientGender)}
                  />
                </div>
              </div>

              <div className="text-xs font-semibold text-[#52716d]">
                <span className="mb-2 block">Sede del gimnasio</span>
                <CustomSelect
                  ariaLabel="Sede del nuevo usuario"
                  value={idLocation}
                  options={locations.map((location) => ({
                    value: String(location.idLocation),
                    label: location.name,
                  }))}
                  placeholder={
                    isLoadingLocations
                      ? 'Cargando sedes...'
                      : locationsError
                        ? 'Sedes no disponibles'
                        : 'Selecciona una sede'
                  }
                  disabled={
                    isLoadingLocations ||
                    locations.length === 0 ||
                    Boolean(locationsError)
                  }
                  onChange={setIdLocation}
                />
                {locationsError && (
                  <p role="alert" className="mt-2 text-xs text-rose-700">
                    {locationsError}
                  </p>
                )}
              </div>
            </>
          )}

          {visibleError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {visibleError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={close}
              disabled={isSubmitting}
              className="rounded-lg border border-[#dce8e7] px-4 py-2.5 text-sm font-semibold text-[#52716d] transition hover:bg-[#f7faf9]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-[#004c4c] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#00645d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Creando…' : 'Crear usuario'}
            </button>
          </div>
        </form>
      </ScrollArea>
    </dialog>
  )
}

export default CreateUserDialog