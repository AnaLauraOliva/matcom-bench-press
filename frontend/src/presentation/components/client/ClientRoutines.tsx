import { useState, type FormEvent } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  Play,
  Send,
  SlidersHorizontal,
} from 'lucide-react'

import type {
  AdjustmentRequestStatus,
  ClientRoutine,
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
  TrainerOption,
} from '../../../domain/entities/ClientTraining'
import CustomSelect from '../common/CustomSelect'
import { RoutineBlockCard } from './routineBlockStrategies'

type ClientRoutinesProps = {
  routines: ClientRoutine[]
  trainers: TrainerOption[]
  adjustmentRequests: RoutineAdjustmentRequest[]
  isSubmittingAdjustment: boolean
  onRequestAdjustment: (
    input: RequestRoutineAdjustmentInput,
  ) => Promise<RoutineAdjustmentRequest>
  onGoToSessions: () => void
}

const ADJUSTMENT_STATUS_STYLES: Record<AdjustmentRequestStatus, string> = {
  Pendiente: 'bg-amber-50 text-amber-700',
  'En revisión': 'bg-sky-50 text-sky-700',
  Aplicado: 'bg-emerald-50 text-emerald-700',
  Rechazado: 'bg-rose-50 text-rose-700',
}

/**
 * Muestra las rutinas asignadas al cliente con su estructura variable de bloques
 * y permite solicitar de forma virtual un ajuste manual a un entrenador específico.
 */
function ClientRoutines({
  routines,
  trainers,
  adjustmentRequests,
  isSubmittingAdjustment,
  onRequestAdjustment,
  onGoToSessions,
}: ClientRoutinesProps) {
  const [selectedRoutineId, setSelectedRoutineId] = useState<number | null>(null)
  const [trainerId, setTrainerId] = useState('')
  const [reason, setReason] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [formSuccess, setFormSuccess] = useState<string | null>(null)

  const currentRoutine =
    routines.find((routine) => routine.id === selectedRoutineId) ??
    routines.find((routine) => routine.isActive) ??
    routines[0] ??
    null

  const handleSubmitAdjustment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!currentRoutine) return

    setFormError(null)
    setFormSuccess(null)

    try {
      await onRequestAdjustment({
        routineId: currentRoutine.id,
        trainerId: Number(trainerId),
        reason,
      })
      setTrainerId('')
      setReason('')
      setFormSuccess(
        'Solicitud enviada. El entrenador seleccionado revisará tu ajuste.',
      )
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'No se pudo enviar la solicitud de ajuste.',
      )
    }
  }

  if (routines.length === 0) {
    return (
      <section className="rounded-2xl border border-[#e3ecea] bg-white p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eaf5f3] text-[#008d82]">
          <ClipboardList size={26} />
        </span>
        <h2 className="mt-4 text-lg font-bold text-[#214c48]">
          Sin rutinas asignadas todavía
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#718783]">
          Cuando un entrenador genere y el jefe de sala apruebe tu plan de
          entrenamiento, podrás consultarlo aquí al instante.
        </p>
      </section>
    )
  }

  return (
    <div className="space-y-6">
      {/* Selector rápido de rutinas asignadas */}
      <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-[#214c48]">Tus rutinas asignadas</h2>
            <p className="mt-1 text-xs text-[#91a29f]">
              Consulta inmediata de bloques, series y tiempos de descanso
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {routines.map((routine) => {
              const selected = currentRoutine?.id === routine.id
              return (
                <button
                  key={routine.id}
                  type="button"
                  onClick={() => {
                    setSelectedRoutineId(routine.id)
                    setFormError(null)
                    setFormSuccess(null)
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                    selected
                      ? 'border-[#00a699] bg-[#eaf5f3] text-[#00645d]'
                      : 'border-[#dce8e7] text-[#607976] hover:bg-[#f7faf9]'
                  }`}
                >
                  {routine.isActive && (
                    <span
                      className="size-2 rounded-full bg-[#00a699]"
                      title="Rutina activa"
                    />
                  )}
                  <span>{routine.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {currentRoutine && (
        <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
          {/* Detalle por bloques variables de la rutina seleccionada */}
          <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-[#edf2f1] pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold text-[#124744]">
                    {currentRoutine.name}
                  </h2>
                  {currentRoutine.isActive && (
                    <span className="rounded-full bg-[#004c4c] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      Activa
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      currentRoutine.status === 'Aprobada'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {currentRoutine.status}
                  </span>
                </div>

                <p className="mt-2 text-xs text-[#718783]">
                  Programa: <strong className="text-[#315652]">{currentRoutine.programName}</strong> ·
                  Entrenador: <strong className="text-[#315652]">{currentRoutine.trainerName}</strong> ·
                  Asignada el {currentRoutine.assignedAt}
                </p>
              </div>

              <button
                type="button"
                onClick={onGoToSessions}
                className="inline-flex items-center gap-2 rounded-xl bg-[#004c4c] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#00645d]"
              >
                <Play size={14} /> Registrar ejecución
              </button>
            </div>

            <div className="space-y-4">
              {currentRoutine.blocks.map((block) => (
                <RoutineBlockCard
                  key={block.id}
                  block={block}
                  exercisesCatalog={currentRoutine.exercises}
                />
              ))}
            </div>
          </section>

          {/* Panel lateral: Solicitud virtual de ajuste y estado */}
          <aside className="space-y-6">
            <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-[#eaf5f3] text-[#008d82]">
                  <SlidersHorizontal size={19} />
                </span>
                <div>
                  <h3 className="font-bold text-[#214c48]">
                    Solicitar ajuste de rutina
                  </h3>
                  <p className="mt-0.5 text-xs text-[#91a29f]">
                    Elige el entrenador que ejecutará el cambio
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmitAdjustment} className="space-y-4">
                <div className="text-xs font-semibold text-[#52716d]">
                  <span className="mb-2 block">Entrenador asignado al ajuste</span>
                  <CustomSelect
                    value={trainerId}
                    placeholder="Selecciona un entrenador"
                    options={trainers.map((trainer) => ({
                      value: String(trainer.id),
                      label: `${trainer.name} · ${trainer.specialty}`,
                    }))}
                    onChange={setTrainerId}
                  />
                </div>

                <label className="block text-xs font-semibold text-[#52716d]">
                  Motivo o detalle del ajuste
                  <textarea
                    required
                    rows={4}
                    maxLength={400}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Ej. Siento mucha sobrecarga en el último circuito o necesito reemplazar un ejercicio por molestia en la rodilla..."
                    className="mt-2 w-full resize-none rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none transition focus:border-[#00a699] focus:ring-2 focus:ring-[#00a699]/10"
                  />
                  <span className="mt-1 block text-right font-normal text-[#91a29f]">
                    {reason.length}/400 caracteres
                  </span>
                </label>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
                  >
                    {formError}
                  </p>
                )}

                {formSuccess && (
                  <p
                    role="status"
                    className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
                  >
                    <CheckCircle2 size={15} className="shrink-0" />
                    {formSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmittingAdjustment || !trainerId}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#008d82] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#00776e] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  <Send size={15} />
                  {isSubmittingAdjustment
                    ? 'Enviando solicitud…'
                    : 'Enviar solicitud'}
                </button>
              </form>
            </section>

            <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
              <h3 className="font-bold text-[#214c48]">
                Historial de ajustes solicitados
              </h3>
              <p className="mt-1 text-xs text-[#91a29f]">
                Seguimiento y respuesta del ajuste manual
              </p>

              {adjustmentRequests.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#91a29f]">
                  Aún no has solicitado ajustes de rutina.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {adjustmentRequests.map((request) => (
                    <article
                      key={request.id}
                      className="rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#214c48]">
                          {request.routineName}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            ADJUSTMENT_STATUS_STYLES[request.status]
                          }`}
                        >
                          {request.status}
                        </span>
                      </div>

                      <p className="mt-1 text-[11px] text-[#78908d]">
                        Para: {request.trainerName} · {request.requestedAt}
                      </p>

                      <p className="mt-2 text-xs leading-5 text-[#52716d]">
                        {request.reason}
                      </p>

                      {request.trainerResponse && (
                        <div className="mt-2.5 rounded-lg border border-[#dce8e7] bg-white p-2.5 text-xs text-[#00645d]">
                          <strong className="block text-[11px]">
                            Resultado del ajuste ({request.resolvedAt ?? 'Resuelto'}):
                          </strong>
                          <span className="mt-0.5 block leading-5 text-[#315652]">
                            {request.trainerResponse}
                          </span>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      )}
    </div>
  )
}

export default ClientRoutines