import { useState } from 'react'
import { BookOpen, Eye } from 'lucide-react'

import DescriptionDialog from '../common/DescriptionDialog'
import ScrollArea from '../common/ScrollArea'
import SectionCard from '../common/SectionCard'
import {
  attendsProgram,
  totalAttendedEnrollments,
  type TrainingProgramSummary,
} from '../../../domain/entities/TrainingProgram'

/**
 * Lista los programas de entrenamiento del gimnasio y marca en cuáles puede
 * actuar el usuario. Incluye el total de inscripciones de los que atiende.
 */
function ProgramsSection({
  programs,
  onViewRoutines,
}: {
  programs: TrainingProgramSummary[]
  onViewRoutines: (programName: string) => void
}) {
  const [selectedProgram, setSelectedProgram] = useState<TrainingProgramSummary | null>(null)
  const totalEnrollments = totalAttendedEnrollments(programs)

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
                    <td className="px-3 py-4 text-[#718783]">
                      <p className="max-w-xs line-clamp-2" title={program.objective}>
                        {program.objective || '—'}
                      </p>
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
    </SectionCard>
  )
}

export default ProgramsSection
