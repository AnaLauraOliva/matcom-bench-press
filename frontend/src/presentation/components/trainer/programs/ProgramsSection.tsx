import { useState } from 'react'
import { BookOpen, BicepsFlexed, Eye, Target } from 'lucide-react'

import DescriptionDialog from '../../common/DescriptionDialog'
import ScrollArea from '../../common/ScrollArea'
import SectionCard from '../../common/SectionCard'
import type { MuscleGroup } from '../../../../domain/entities/Exercise'
import {
  attendsProgram,
  totalAttendedEnrollments,
  type TrainingProgramSummary,
} from '../../../../domain/entities/TrainingProgram'
import { createProgramRepository } from '../../../../infrastructure/repositories/programs/programRepositoryFactory'

const programRepository = createProgramRepository()

/**
 * Lista los programas de entrenamiento del gimnasio y marca en cuáles puede
 * actuar el usuario. Incluye el total de inscripciones de los que atiende y
 * muestra el objetivo y los grupos musculares de cada programa en modales.
 */
function ProgramsSection({
  programs,
  onViewRoutines,
}: {
  programs: TrainingProgramSummary[]
  onViewRoutines: (programName: string) => void
}) {
  const [selectedProgram, setSelectedProgram] = useState<TrainingProgramSummary | null>(null)
  const [selectedObjective, setSelectedObjective] = useState<TrainingProgramSummary | null>(null)
  const [muscleGroupsDialog, setMuscleGroupsDialog] = useState<{
    program: TrainingProgramSummary
    groups: MuscleGroup[] | null
    error: boolean
  } | null>(null)
  const totalEnrollments = totalAttendedEnrollments(programs)

  /** Consulta los grupos musculares del programa y abre su modal. */
  const openMuscleGroups = async (program: TrainingProgramSummary) => {
    setMuscleGroupsDialog({ program, groups: null, error: false })

    try {
      const groups = await programRepository.getMuscleGroups(program.id)
      setMuscleGroupsDialog((current) =>
        current?.program.id === program.id ? { ...current, groups } : current,
      )
    } catch {
      setMuscleGroupsDialog((current) =>
        current?.program.id === program.id ? { ...current, error: true } : current,
      )
    }
  }

  return (
    <SectionCard>
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-bold text-[#214c48]">Programas de entrenamiento</h2>
          <p className="mt-1 text-xs text-[#91a29f]">
            {programs.length} {programs.length === 1 ? 'programa registrado' : 'programas registrados'}
          </p>
        </div>

        <div className="rounded-xl border border-[#cce8e2] bg-[#f0faf7] px-4 py-3">
          <p className="text-xs font-semibold text-[#658c85]">Total de inscripciones</p>
          <p className="text-2xl font-extrabold text-[#176b60]">{totalEnrollments}</p>
          <p className="text-xs text-[#658c85]">en los programas que atiendes</p>
        </div>
      </div>

      {programs.length === 0 ? (
        <p className="py-12 text-center text-sm text-[#91a29f]">
          No hay programas de entrenamiento registrados.
        </p>
      ) : (
        <ScrollArea className="overflow-x-auto">
          <table className="w-full min-w-270 text-left text-sm">
            <thead>
              <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
                <th className="px-3 py-3 font-bold">Programa</th>
                <th className="px-3 py-3 font-bold">Descripción</th>
                <th className="px-3 py-3 font-bold">Objetivo</th>
                <th className="px-3 py-3 font-bold">Grupos musculares</th>
                <th className="px-3 py-3 font-bold">Activo</th>
                <th className="px-3 py-3 font-bold">Rutinas</th>
                <th className="px-3 py-3 font-bold">Inscripciones</th>
                <th className="px-3 py-3 font-bold">Atiende</th>
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody>
              {programs.map((program) => {
                const attended = attendsProgram(program)
                return (
                  <tr key={program.id} className="border-b border-[#f0f4f3] last:border-0">
                    <td className="px-3 py-4 font-semibold text-[#315652]">{program.name}</td>
                    <td className="px-3 py-4">
                      {program.description ? (
                        <button
                          type="button"
                          onClick={() => setSelectedProgram(program)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                        >
                          <BookOpen size={15} />
                          Leer descripción
                        </button>
                      ) : (
                        <span className="text-[#718783]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-4">
                      {program.objective ? (
                        <button
                          type="button"
                          onClick={() => setSelectedObjective(program)}
                          aria-label={`Leer objetivo de ${program.name}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c]"
                        >
                          <Target size={15} />
                          Leer objetivo
                        </button>
                      ) : (
                        <span className="text-[#718783]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-4">
                      <button
                        type="button"
                        disabled={!attended}
                        title={
                          attended ? undefined : 'No atiendes este programa'
                        }
                        onClick={() => void openMuscleGroups(program)}
                        aria-label={`Ver grupos musculares de ${program.name}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c] disabled:cursor-not-allowed disabled:text-[#b3c1bf]"
                      >
                        <BicepsFlexed size={15} />
                        Ver grupos musculares
                      </button>
                    </td>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${program.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                      >
                        {program.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-3 py-4 text-[#718783]">{program.routineCount}</td>
                    <td className="px-3 py-4 text-[#718783]">{program.enrolledClientsCount}</td>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${attended ? 'bg-[#e8f4f2] text-[#00645d]' : 'bg-slate-100 text-slate-500'}`}
                      >
                        {attended ? 'Sí' : 'No'}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      <button
                        type="button"
                        disabled={!attended}
                        title={attended ? undefined : 'No atiendes este programa'}
                        onClick={() => onViewRoutines(program.name)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008d82] transition hover:text-[#004c4c] disabled:cursor-not-allowed disabled:text-[#b3c1bf]"
                      >
                        <Eye size={15} />
                        Ver rutinas
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>
      )}

      {selectedProgram && (
        <DescriptionDialog
          title={selectedProgram.name}
          subtitle="Descripción del programa"
          description={selectedProgram.description}
          onClose={() => setSelectedProgram(null)}
        />
      )}

      {selectedObjective && (
        <DescriptionDialog
          title={selectedObjective.name}
          subtitle="Objetivo del programa"
          description={selectedObjective.objective}
          onClose={() => setSelectedObjective(null)}
        />
      )}

      {muscleGroupsDialog && (
        <DescriptionDialog
          title={muscleGroupsDialog.program.name}
          subtitle="Grupos musculares del programa"
          closeLabel="Cerrar grupos musculares"
          onClose={() => setMuscleGroupsDialog(null)}
        >
          {muscleGroupsDialog.error ? (
            <p className="text-sm leading-6 text-rose-700">
              No se pudieron cargar los grupos musculares.
            </p>
          ) : muscleGroupsDialog.groups === null ? (
            <p className="text-sm leading-6 text-[#718783]">
              Cargando grupos musculares…
            </p>
          ) : muscleGroupsDialog.groups.length === 0 ? (
            <p className="text-sm leading-6 text-[#718783]">
              Este programa no tiene grupos musculares definidos.
            </p>
          ) : (
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-[#52716d]">
              {muscleGroupsDialog.groups.map((group) => (
                <li key={group.id}>{group.name}</li>
              ))}
            </ul>
          )}
        </DescriptionDialog>
      )}
    </SectionCard>
  )
}

export default ProgramsSection
