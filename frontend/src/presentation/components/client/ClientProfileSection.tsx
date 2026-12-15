import { useState } from 'react'
import { MapPin, User } from 'lucide-react'

import type {
  ClientGender,
  ClientProfile,
  UpdateClientProfileInput,
} from '../../../domain/entities/ClientProfile'
import type { Location } from '../../../domain/entities/Location'
import CustomSelect from '../common/CustomSelect'
import NumberField from '../common/NumberField'
import ProfileSection from '../common/ProfileSection'

type ClientProfileSectionProps = {
  profile: ClientProfile | null
  locations: Location[]
  isUpdating: boolean
  isDeactivating: boolean
  profileError: string | null
  profileSuccess: string | null
  onUpdateProfile: (input: UpdateClientProfileInput) => Promise<ClientProfile>
  onDeactivateAccount: () => Promise<void>
  onClearFeedback: () => void
}

const GENDER_LABELS: Record<ClientGender, string> = {
  FEMENINO: 'Femenino',
  MASCULINO: 'Masculino',
  OTRO: 'Otro',
}

/**
 * Sección de perfil personal del cliente.
 * Añade al perfil compartido la edad, el género y la sede editable.
 */
function ClientProfileSection({
  profile,
  locations,
  isUpdating,
  isDeactivating,
  profileError,
  profileSuccess,
  onUpdateProfile,
  onDeactivateAccount,
  onClearFeedback,
}: ClientProfileSectionProps) {
  const [age, setAge] = useState('')
  const [gender, setGender] = useState<ClientGender>('OTRO')
  const [idLocation, setIdLocation] = useState('')

  const startEditing = () => {
    if (!profile) return
    setAge(String(profile.age))
    setGender(profile.gender)
    setIdLocation(String(profile.location.idLocation))
  }

  return (
    <ProfileSection
      profile={profile}
      programs={(profile?.enrolledPrograms ?? []).map((program) => ({
        id: program.programId,
        name: program.programName,
        state: program.state,
        objective: program.programObjective,
        date: program.registrationDate,
      }))}
      programsTitle="Programas inscritos"
      programsSubtitle="Planes de entrenamiento vinculados a tu cuenta"
      programsEmptyMessage="No tienes inscripciones registradas."
      deactivateDescription="Tu cuenta quedará inactiva de forma lógica conservando tu historial de sesiones en la base de datos."
      isUpdating={isUpdating}
      isDeactivating={isDeactivating}
      profileError={profileError}
      profileSuccess={profileSuccess}
      onSave={(input) =>
        onUpdateProfile({
          ...input,
          age: Number(age),
          gender,
          idLocation: Number(idLocation),
        })
      }
      onDeactivateAccount={onDeactivateAccount}
      onClearFeedback={onClearFeedback}
      onStartEditing={startEditing}
      renderDetailFields={
        profile && (
          <>
            <div className="rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-4">
              <dt className="flex items-center gap-2 text-xs font-semibold text-[#78908d]">
                <User size={14} /> Edad y género
              </dt>
              <dd className="mt-1.5 text-sm font-bold text-[#214c48]">
                {profile.age} años · {GENDER_LABELS[profile.gender]}
              </dd>
            </div>

            <div className="rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-4">
              <dt className="flex items-center gap-2 text-xs font-semibold text-[#78908d]">
                <MapPin size={14} /> Sede asignada
              </dt>
              <dd className="mt-1.5 text-sm font-bold text-[#214c48]">
                {profile.location.name}
              </dd>
            </div>
          </>
        )
      }
      renderEditFields={() => (
        <>
          <label className="block text-xs font-semibold text-[#52716d]">
            <span className="mb-2 block">Edad</span>
            <NumberField name="age" value={age} onChange={setAge} />
          </label>

          <div className="text-xs font-semibold text-[#52716d]">
            <span className="mb-2 block">Género</span>
            <CustomSelect
              value={gender}
              placeholder="Selecciona un género"
              ariaLabel="Género"
              options={[
                { value: 'FEMENINO', label: 'Femenino' },
                { value: 'MASCULINO', label: 'Masculino' },
                { value: 'OTRO', label: 'Otro' },
              ]}
              onChange={(value) => setGender(value as ClientGender)}
            />
          </div>

          <div className="text-xs font-semibold text-[#52716d]">
            <span className="mb-2 block">Sede del gimnasio</span>
            <CustomSelect
              value={idLocation}
              placeholder="Selecciona una sede"
              ariaLabel="Sede del gimnasio"
              options={locations.map((location) => ({
                value: String(location.idLocation),
                label: location.name,
              }))}
              onChange={setIdLocation}
            />
          </div>
        </>
      )}
    />
  )
}

export default ClientProfileSection
