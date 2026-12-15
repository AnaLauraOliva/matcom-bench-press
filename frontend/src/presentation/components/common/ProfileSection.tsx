import { useState, type FormEvent, type ReactNode } from 'react'
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Mail,
  Phone,
  ShieldAlert,
  X,
} from 'lucide-react'

import { formatDate } from '../../utils/formatDate'
import ConfirmDialog from './ConfirmDialog'

/** Datos comunes del perfil de un usuario autenticado. */
export type ProfileSectionData = {
  idUser: number
  name: string
  email: string
  phone: string
  registerDate: string
  active: boolean
}

/** Programa mostrado en la tarjeta lateral del perfil. */
export type ProfileSectionProgram = {
  id: number
  name: string
  state: string
  objective: string
  /** Fecha de inscripción; se omite cuando el vínculo no la tiene. */
  date?: string
}

/** Campos comunes editables enviados al guardar el perfil. */
export type ProfileBaseInput = {
  name: string
  email: string
  phone: string
  password?: string
}

type ProfileSectionProps = {
  profile: ProfileSectionData | null
  programs: ProfileSectionProgram[]
  programsTitle: string
  programsSubtitle: string
  programsEmptyMessage: string
  deactivateDescription: string
  isUpdating: boolean
  isDeactivating: boolean
  profileError: string | null
  profileSuccess: string | null
  onSave: (input: ProfileBaseInput) => Promise<unknown>
  onDeactivateAccount: () => Promise<void>
  onClearFeedback: () => void
  /** Campos propios de cada rol dentro del formulario de edición. */
  renderEditFields?: () => ReactNode
  /** Tarjetas propias de cada rol dentro de la vista de solo lectura. */
  renderDetailFields?: ReactNode
  onStartEditing?: () => void
  onCancelEditing?: () => void
}

/**
 * Sección de perfil personal compartida por clientes y entrenadores.
 * Gestiona los datos comunes (nombre, correo, teléfono y contraseña opcional),
 * los programas vinculados y la desactivación lógica de la cuenta.
 */
function ProfileSection({
  profile,
  programs,
  programsTitle,
  programsSubtitle,
  programsEmptyMessage,
  deactivateDescription,
  isUpdating,
  isDeactivating,
  profileError,
  profileSuccess,
  onSave,
  onDeactivateAccount,
  onClearFeedback,
  renderEditFields,
  renderDetailFields,
  onStartEditing,
  onCancelEditing,
}: ProfileSectionProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')

  if (!profile) {
    return (
      <section className="rounded-2xl border border-[#e3ecea] bg-white p-8 text-sm text-[#718783]">
        No se pudo cargar la información del perfil.
      </section>
    )
  }

  const startEditing = () => {
    onClearFeedback()
    setName(profile.name)
    setEmail(profile.email)
    setPhone(profile.phone)
    setPassword('')
    setShowPassword(false)
    onStartEditing?.()
    setIsEditing(true)
  }

  const cancelEditing = () => {
    onClearFeedback()
    setPassword('')
    onCancelEditing?.()
    setIsEditing(false)
  }

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    try {
      await onSave({
        name,
        email,
        phone,
        ...(password.trim() ? { password } : {}),
      })
      setPassword('')
      setIsEditing(false)
    } catch {
      // El error queda reflejado en `profileError` desde el ViewModel.
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#edf2f1] pb-5">
            <div className="flex items-center gap-3.5">
              <div className="grid size-12 place-items-center rounded-2xl bg-[#004c4c] text-lg font-extrabold text-white">
                {profile.name.slice(0, 1).toUpperCase() || 'C'}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-[#124744]">
                    {profile.name}
                  </h2>
                  <span className="rounded-full bg-[#eaf5f3] px-2.5 py-0.5 text-[11px] font-bold text-[#00645d]">
                    ID #{profile.idUser}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#78908d]">
                  Miembro desde {formatDate(profile.registerDate)} ·{' '}
                  {profile.active ? 'Cuenta activa' : 'Cuenta desactivada'}
                </p>
              </div>
            </div>

            {!isEditing && (
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-2 rounded-xl border border-[#dce8e7] px-4 py-2 text-xs font-bold text-[#315652] transition hover:bg-[#f4f8f7]"
              >
                <Edit3 size={14} /> Editar datos
              </button>
            )}
          </div>

          {profileError && (
            <p
              role="alert"
              className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
            >
              {profileError}
            </p>
          )}

          {profileSuccess && (
            <p
              role="status"
              className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700"
            >
              <CheckCircle2 size={15} className="shrink-0" />
              {profileSuccess}
            </p>
          )}

          {isEditing ? (
            <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#52716d]">
                Nombre completo
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
                />
              </label>

              <label className="block text-xs font-semibold text-[#52716d]">
                Correo electrónico
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
                />
              </label>

              <label className="block text-xs font-semibold text-[#52716d]">
                Teléfono
                <input
                  type="tel"
                  required
                  inputMode="numeric"
                  maxLength={30}
                  value={phone}
                  onChange={(event) =>
                    setPhone(event.target.value.replace(/\D/g, ''))
                  }
                  className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none focus:border-[#00a699]"
                />
              </label>

              {renderEditFields?.()}

              <label className="block text-xs font-semibold text-[#52716d] sm:col-span-2">
                Nueva contraseña (opcional)
                <span className="relative mt-2 flex items-center">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    minLength={8}
                    maxLength={72}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Déjalo vacío para mantener tu contraseña actual"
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

              <div className="mt-2 flex flex-wrap gap-3 sm:col-span-2">
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#004c4c] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#00645d] disabled:opacity-60"
                >
                  {isUpdating ? 'Guardando…' : 'Guardar cambios'}
                </button>

                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={isUpdating}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#dce8e7] px-4 py-2.5 text-sm font-bold text-[#607976] transition hover:bg-[#f4f8f7]"
                >
                  <X size={15} /> Cancelar
                </button>
              </div>
            </form>
          ) : (
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold text-[#78908d]">
                  <Mail size={14} /> Correo electrónico
                </dt>
                <dd className="mt-1.5 text-sm font-bold text-[#214c48]">
                  {profile.email}
                </dd>
              </div>

              <div className="rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold text-[#78908d]">
                  <Phone size={14} /> Teléfono
                </dt>
                <dd className="mt-1.5 text-sm font-bold text-[#214c48]">
                  {profile.phone}
                </dd>
              </div>

              {renderDetailFields}
            </dl>
          )}
        </section>

        <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#eaf5f3] text-[#008d82]">
              <BookOpen size={19} />
            </span>
            <div>
              <h3 className="font-bold text-[#214c48]">{programsTitle}</h3>
              <p className="mt-0.5 text-xs text-[#91a29f]">{programsSubtitle}</p>
            </div>
          </div>

          {programs.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#91a29f]">
              {programsEmptyMessage}
            </p>
          ) : (
            <div className="space-y-3">
              {programs.map((program) => (
                <article
                  key={program.id}
                  className="rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#214c48]">
                      {program.name}
                    </h4>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        program.state === 'Activo'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {program.state}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-[#52716d]">
                    {program.objective}
                  </p>
                  {program.date && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-[#829693]">
                      <Calendar size={12} /> Inscrito el{' '}
                      {formatDate(program.date)}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-rose-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
              <ShieldAlert size={20} />
            </span>
            <div>
              <h3 className="font-bold text-rose-800">Desactivar cuenta</h3>
              <p className="mt-1 text-xs leading-5 text-[#718783]">
                {deactivateDescription}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isDeactivating}
            onClick={() => setShowDeactivateDialog(true)}
            className="shrink-0 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
          >
            Desactivar mi cuenta
          </button>
        </div>
      </section>

      {showDeactivateDialog && (
        <ConfirmDialog
          title="Desactivar cuenta"
          message="¿Confirmas que deseas desactivar tu cuenta? Se cerrará tu sesión y no podrás volver a iniciar sesión hasta que un administrador la reactive."
          confirmLabel={isDeactivating ? 'Desactivando…' : 'Sí, desactivar'}
          confirmTone="danger"
          onConfirm={() => {
            setShowDeactivateDialog(false)
            void onDeactivateAccount()
          }}
          onCancel={() => setShowDeactivateDialog(false)}
        />
      )}
    </div>
  )
}

export default ProfileSection
