import { Award } from 'lucide-react'

import type {
  TrainerProfile,
  UpdateTrainerProfileInput,
} from '../../../../domain/entities/TrainerProfile'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'
import ProfileSection from '../../common/ProfileSection'

type TrainerProfileSectionProps = {
  profile: TrainerProfile | null
  programs: TrainingProgramSummary[]
  isUpdating: boolean
  isDeactivating: boolean
  profileError: string | null
  profileSuccess: string | null
  onUpdateProfile: (
    input: UpdateTrainerProfileInput,
  ) => Promise<TrainerProfile>
  onDeactivateAccount: () => Promise<void>
  onClearFeedback: () => void
}

/**
 * Sección de perfil personal del entrenador o jefe de sala.
 * Muestra la especialidad como dato de solo lectura y los programas que atiende.
 */
function TrainerProfileSection({
  profile,
  programs,
  isUpdating,
  isDeactivating,
  profileError,
  profileSuccess,
  onUpdateProfile,
  onDeactivateAccount,
  onClearFeedback,
}: TrainerProfileSectionProps) {
  return (
    <ProfileSection
      profile={profile}
      programs={programs.map((program) => ({
        id: program.id,
        name: program.name,
        state: program.active ? 'Activo' : 'Inactivo',
        objective: program.objective,
      }))}
      programsTitle="Programas que atiende"
      programsSubtitle="Planes de entrenamiento que generas o validas"
      programsEmptyMessage="No atiendes programas de entrenamiento."
      deactivateDescription="Tu cuenta quedará inactiva de forma lógica conservando tu historial en la base de datos."
      isUpdating={isUpdating}
      isDeactivating={isDeactivating}
      profileError={profileError}
      profileSuccess={profileSuccess}
      onSave={onUpdateProfile}
      onDeactivateAccount={onDeactivateAccount}
      onClearFeedback={onClearFeedback}
      renderDetailFields={
        profile && (
          <div className="rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-4">
            <dt className="flex items-center gap-2 text-xs font-semibold text-[#78908d]">
              <Award size={14} /> Especialidad
            </dt>
            <dd className="mt-1.5 text-sm font-bold text-[#214c48]">
              {profile.specialty}
            </dd>
          </div>
        )
      }
      renderEditFields={() =>
        profile && (
          <label className="block text-xs font-semibold text-[#52716d] sm:col-span-2">
            Especialidad
            <input
              type="text"
              readOnly
              value={profile.specialty}
              aria-readonly="true"
              className="mt-2 w-full rounded-xl border border-[#dce8e7] bg-[#f1f5f4] px-3 py-2.5 text-sm font-normal text-[#718783] outline-none"
            />
            <span className="mt-1.5 block text-[11px] font-normal text-[#91a29f]">
              La especialidad solo puede modificarla un administrador.
            </span>
          </label>
        )
      }
    />
  )
}

export default TrainerProfileSection
