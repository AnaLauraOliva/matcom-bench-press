import { useEffect, useState, type FormEvent } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  Play,
  Send,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react'

import type {
  AdjustmentRequestStatus,
  AvailableProgramRoutine,
  ClientRoutine,
  ClientRoutineAssignmentRequest,
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
  TrainerOption,
} from '../../../domain/entities/ClientTraining'
import type { ClientProgram } from '../../../domain/entities/ClientProfile'
import { formatDate } from '../../utils/formatDate'
import ConfirmDialog from '../common/ConfirmDialog'
import CustomSelect from '../common/CustomSelect'
import ExportPdfButton from '../common/ExportPdfButton'
import { RoutineBlockCard } from './routineBlockStrategies'

type ClientRoutinesProps = {
  routines: ClientRoutine[]
  enrolledPrograms?: ClientProgram[]
  availableRoutines?: AvailableProgramRoutine[]
  routineAssignmentRequests?: ClientRoutineAssignmentRequest[]
  adjustmentRequests: RoutineAdjustmentRequest[]
  trainersByRoutine: Record<number, TrainerOption[]>
  isSubmittingAdjustment: boolean
  isSubmittingRoutineRequest?: boolean
  isLoadingAvailableRoutines?: boolean
  onLoadTrainersForRoutine: (routineId: number) => Promise<TrainerOption[]>
  onLoadAvailableRoutines?: (programId: number) => Promise<void>
  onRequestAdjustment: (
    input: RequestRoutineAdjustmentInput,
  ) => Promise<RoutineAdjustmentRequest>
  onCancelAdjustment: (requestId: number) => Promise<RoutineAdjustmentRequest>
  onRequestRoutineAssignment?: (routineId: number) => Promise<void>
  onCancelRoutineAssignment?: (requestId: number) => Promise<void>
  onGoToSessions: () => void
}

const NO_PROGRAMS: ClientProgram[] = []

const ADJUSTMENT_STATUS_STYLES: Record<AdjustmentRequestStatus, string> = {
  Pendiente: 'bg-amber-50 text-amber-700',
  'En revisión': 'bg-sky-50 text-sky-700',
  Aplicado: 'bg-emerald-50 text-emerald-700',
  Rechazado: 'bg-rose-50 text-rose-700',
  Cancelada: 'bg-slate-100 text-slate-600',
}

/**
 * Muestra las rutinas asignadas al cliente con su estructura variable de
 * bloques, exportación a PDF y solicitud/cancelación de ajustes.
 */
function ClientRoutines({
  routines,
  enrolledPrograms = NO_PROGRAMS,
  availableRoutines = [],
  routineAssignmentRequests = [],
  adjustmentRequests,
  trainersByRoutine,
  isSubmittingAdjustment,
  isSubmittingRoutineRequest = false,
  isLoadingAvailableRoutines = false,
  onLoadTrainersForRoutine,
  onLoadAvailableRoutines,
  onRequestAdjustment,
  onCancelAdjustment,
  onRequestRoutineAssignment,
  onCancelRoutineAssignment,
  onGoToSessions,
}: ClientRoutinesProps) {
  const [selectedRoutineId, setSelectedRoutineId] = useState<number | null>(null)
  const [trainerId, setTrainerId] = useState('')
  const [reason, setReason] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [formSuccess, setFormSuccess] = useState<string | null>(null)
  const [cancelTarget, setCancelTarget] =
    useState<RoutineAdjustmentRequest | null>(null)
  const [assignmentProgramId, setAssignmentProgramId] = useState<number | ''>('')
  const [assignmentError, setAssignmentError] = useState<string | null>(null)
  const [assignmentSuccess, setAssignmentSuccess] = useState<string | null>(
    null,
  )
  const [assignmentCancelTarget, setAssignmentCancelTarget] =
    useState<ClientRoutineAssignmentRequest | null>(null)

  useEffect(() => {
    if (!onLoadAvailableRoutines || enrolledPrograms.length === 0) return
    const initialProgram =
      enrolledPrograms.find((program) => program.state === 'Activo') ??
      enrolledPrograms[0]
    void onLoadAvailableRoutines(initialProgram.programId)
  }, [enrolledPrograms, onLoadAvailableRoutines])

  const activeAssignmentProgramId =
    assignmentProgramId ||
    enrolledPrograms.find((program) => program.state === 'Activo')?.programId ||
    enrolledPrograms[0]?.programId ||
    ''

  const currentRoutine =
    routines.find((routine) => routine.id === selectedRoutineId) ??
    routines.find((routine) => routine.isActive) ??
    routines[0] ??
    null

  const eligibleTrainers = currentRoutine
    ? trainersByRoutine[currentRoutine.id] ?? []
    : []

  const hasOpenRequestForRoutine = currentRoutine
    ? adjustmentRequests.some(
        (request) =>
          request.routineId === currentRoutine.id &&
          (request.state === 'Pendiente' || request.state === 'En revisión'),
      )
    : false

  const isRoutineInactive = currentRoutine ? !currentRoutine.isActive : false

  const handleSelectRoutine = (routineId: number) => {
    setSelectedRoutineId(routineId)
    setTrainerId('')
    setFormError(null)
    setFormSuccess(null)
    void onLoadTrainersForRoutine(routineId)
  }

  const handleSubmitAdjustment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!currentRoutine || !currentRoutine.isActive) return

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
        'Solicitud enviada. El entrenador seleccionado atenderá tu ajuste.',
      )
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'No se pudo enviar la solicitud de ajuste.',
      )
    }
  }

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return
    setFormError(null)
    setFormSuccess(null)

    try {
      await onCancelAdjustment(cancelTarget.id)
      setCancelTarget(null)
      setFormSuccess('Solicitud de ajuste cancelada.')
    } catch (error) {
      setCancelTarget(null)
      setFormError(
        error instanceof Error
          ? error.message
          : 'No se pudo cancelar la solicitud.',
      )
    }
  }

  const handleSelectAssignmentProgram = (value: string) => {
    const programId = Number(value)
    setAssignmentProgramId(programId || '')
    setAssignmentError(null)
    setAssignmentSuccess(null)
    if (programId && onLoadAvailableRoutines) {
      void onLoadAvailableRoutines(programId)
    }
  }

  const handleRequestRoutineAssignment = async (routineId: number) => {
    if (!onRequestRoutineAssignment) return
    setAssignmentError(null)
    setAssignmentSuccess(null)
    try {
      await onRequestRoutineAssignment(routineId)
      setAssignmentSuccess('Solicitud de asignación enviada.')
    } catch (error) {
      setAssignmentError(
        error instanceof Error
          ? error.message
          : 'No se pudo enviar la solicitud de asignación.',
      )
    }
  }

  const handleConfirmAssignmentCancel = async () => {
    if (!assignmentCancelTarget || !onCancelRoutineAssignment) return
    setAssignmentError(null)
    setAssignmentSuccess(null)
    try {
      await onCancelRoutineAssignment(assignmentCancelTarget.id)
      setAssignmentSuccess('Solicitud de asignación cancelada.')
    } catch (error) {
      setAssignmentError(
        error instanceof Error
          ? error.message
          : 'No se pudo cancelar la solicitud de asignación.',
      )
    } finally {
      setAssignmentCancelTarget(null)
    }
  }

  const assignmentSection = onRequestRoutineAssignment ? (
    <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6 print:hidden">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-[#eaf5f3] text-[#008d82]">
          <ClipboardList size={19} />
        </span>
        <div>
          <h2 className="font-bold text-[#214c48]">
            Solicitar una rutina aprobada
          </h2>
          <p className="mt-0.5 text-xs text-[#91a29f]">
            El jefe de sala asignará la rutina que solicites
          </p>
        </div>
      </div>

      {enrolledPrograms.length === 0 ? (
        <p className="text-xs text-[#718783]">
          Inscríbete a un programa para poder solicitar una de sus rutinas.
        </p>
      ) : (
        <div className="text-xs font-semibold text-[#52716d]">
          <span className="mb-2 block">Programa</span>
          <CustomSelect
            value={String(activeAssignmentProgramId)}
            placeholder="Selecciona un programa"
            options={enrolledPrograms.map((program) => ({
              value: String(program.programId),
              label: program.programName,
            }))}
            onChange={handleSelectAssignmentProgram}
          />
        </div>
      )}

      {activeAssignmentProgramId !== '' && (
        <div className="mt-4">
          {isLoadingAvailableRoutines ? (
            <p className="text-xs text-[#91a29f]">
              Cargando rutinas disponibles…
            </p>
          ) : availableRoutines.length === 0 ? (
            <p className="text-xs text-[#91a29f]">
              No hay rutinas aprobadas sin asignar en este programa.
            </p>
          ) : (
            <ul className="space-y-2">
              {availableRoutines.map((routine) => {
                const hasPendingRequest = routineAssignmentRequests.some(
                  (request) => request.routineId === routine.id,
                )
                return (
                  <li
                    key={routine.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#edf2f1] bg-[#f8fbfa] px-3.5 py-3"
                  >
                    <span className="text-xs font-bold text-[#214c48]">
                      {routine.name}
                    </span>
                    <button
                      type="button"
                      disabled={isSubmittingRoutineRequest || hasPendingRequest}
                      onClick={() =>
                        void handleRequestRoutineAssignment(routine.id)
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#008d82] transition hover:text-[#004c4c] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send size={14} />
                      {hasPendingRequest
                        ? 'Solicitud pendiente'
                        : 'Solicitar asignación'}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      {routineAssignmentRequests.length > 0 && (
        <div className="mt-5 border-t border-[#edf2f1] pt-4">
          <h3 className="text-xs font-bold text-[#214c48]">
            Mis solicitudes de asignación
          </h3>
          <div className="mt-2 space-y-2">
            {routineAssignmentRequests.map((request) => (
              <div
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f8fbfa] px-3.5 py-2.5"
              >
                <span className="text-xs text-[#315652]">
                  <strong>{request.routineName}</strong> · {request.type} ·{' '}
                  {formatDate(request.date)}
                </span>
                {onCancelRoutineAssignment && (
                  <button
                    type="button"
                    disabled={isSubmittingRoutineRequest}
                    onClick={() => setAssignmentCancelTarget(request)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 transition hover:text-rose-700 disabled:opacity-50"
                  >
                    <XCircle size={14} /> Cancelar asignación
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {assignmentError && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          {assignmentError}
        </p>
      )}

      {assignmentSuccess && (
        <p
          role="status"
          className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
        >
          <CheckCircle2 size={15} className="shrink-0" />
          {assignmentSuccess}
        </p>
      )}
    </section>
  ) : null

  if (routines.length === 0) {
    return (
      <div className="space-y-6">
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
        {assignmentSection}
        {assignmentCancelTarget && (
          <ConfirmDialog
            title="Cancelar solicitud de asignación"
            message={`¿Deseas cancelar la solicitud de la rutina «${assignmentCancelTarget.routineName}»?`}
            confirmLabel="Sí, cancelar solicitud"
            confirmTone="danger"
            onConfirm={() => void handleConfirmAssignmentCancel()}
            onCancel={() => setAssignmentCancelTarget(null)}
          />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6 print:hidden">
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
                  onClick={() => handleSelectRoutine(routine.id)}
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

      {assignmentSection}

      {currentRoutine && (
        <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr] print:block">
          <div className="mb-4 hidden border-b border-[#dce8e7] pb-3 print:block">
            <p className="text-xs font-bold uppercase tracking-wider text-[#008d82]">
              MatCom Bench Press · Plan de entrenamiento
            </p>
          </div>

          <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6 print:border-0 print:p-0">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-[#edf2f1] pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold text-[#124744]">
                    {currentRoutine.name}
                  </h2>
                  {currentRoutine.isActive ? (
                    <span className="rounded-full bg-[#004c4c] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      Activa
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                      {currentRoutine.assignmentState ?? 'Inactiva'}
                    </span>
                  )}
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    {currentRoutine.validationStatus}
                  </span>
                </div>

                <p className="mt-2 text-xs text-[#718783]">
                  Programas:{' '}
                  <strong className="text-[#315652]">
                    {currentRoutine.programNames.join(', ') || '—'}
                  </strong>{' '}
                  · Entrenador:{' '}
                  <strong className="text-[#315652]">
                    {currentRoutine.creatorName}
                  </strong>{' '}
                  · {formatDate(currentRoutine.date)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <ExportPdfButton
                  label="Exportar rutina a PDF"
                  documentTitle={`MatCom-Rutina-${currentRoutine.name}`}
                />
                <button
                  type="button"
                  disabled={isRoutineInactive}
                  title={
                    isRoutineInactive
                      ? 'Solo puedes registrar ejecuciones en rutinas activas'
                      : undefined
                  }
                  onClick={onGoToSessions}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#004c4c] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#00645d] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  <Play size={14} /> Registrar ejecución
                </button>
              </div>
            </div>

            {!currentRoutine.hasStructure ||
            currentRoutine.blocks.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#91a29f]">
                Esta rutina aún no tiene bloques registrados.
              </p>
            ) : (
              <div className="space-y-4">
                {currentRoutine.blocks.map((block) => (
                  <RoutineBlockCard
                    key={`${block.order}-${block.type}`}
                    block={block}
                  />
                ))}
              </div>
            )}
          </section>

          <aside className="space-y-6 print:hidden">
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
                    Solo entrenadores autorizados en esta rutina
                  </p>
                </div>
              </div>

              {isRoutineInactive && (
                <p className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700">
                  Esta rutina no está activa (estado:{' '}
                  {currentRoutine.assignmentState ?? 'Inactiva'}). Solo puedes
                  solicitar ajustes para una rutina asignada en estado Activo.
                </p>
              )}

              {!isRoutineInactive && hasOpenRequestForRoutine && (
                <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                  Ya tienes una solicitud abierta para esta rutina. Puedes
                  cancelarla abajo si deseas enviar una nueva.
                </p>
              )}

              <form onSubmit={handleSubmitAdjustment} className="space-y-4">
                <div className="text-xs font-semibold text-[#52716d]">
                  <span className="mb-2 block">Entrenador responsable</span>
                  <CustomSelect
                    value={trainerId}
                    placeholder={
                      eligibleTrainers.length === 0
                        ? 'Sin entrenadores disponibles'
                        : 'Selecciona un entrenador'
                    }
                    disabled={
                      eligibleTrainers.length === 0 ||
                      hasOpenRequestForRoutine ||
                      isRoutineInactive
                    }
                    options={eligibleTrainers.map((trainer) => ({
                      value: String(trainer.trainerId),
                      label: `${trainer.name} · ${trainer.specialty}${
                        trainer.isHeadTrainer ? ' (Jefe de sala)' : ''
                      }`,
                    }))}
                    onChange={setTrainerId}
                  />
                </div>

                <label className="block text-xs font-semibold text-[#52716d]">
                  Motivo del ajuste (opcional)
                  <textarea
                    rows={4}
                    maxLength={500}
                    disabled={hasOpenRequestForRoutine || isRoutineInactive}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Ej. Siento demasiada carga en el último circuito o necesito reemplazar un ejercicio..."
                    className="mt-2 w-full resize-none rounded-xl border border-[#dce8e7] bg-[#fbfdfd] px-3 py-2.5 text-sm font-normal text-[#173f3d] outline-none transition focus:border-[#00a699] focus:ring-2 focus:ring-[#00a699]/10 disabled:opacity-60"
                  />
                  <span className="mt-1 block text-right font-normal text-[#91a29f]">
                    {reason.length}/500 caracteres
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
                  disabled={
                    isSubmittingAdjustment ||
                    !trainerId ||
                    hasOpenRequestForRoutine ||
                    isRoutineInactive
                  }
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
                Seguimiento, cancelación y resultado del ajuste
              </p>

              {adjustmentRequests.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#91a29f]">
                  Aún no has solicitado ajustes de rutina.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {adjustmentRequests.map((request) => {
                    const isOpen =
                      request.state === 'Pendiente' ||
                      request.state === 'En revisión'

                    return (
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
                              ADJUSTMENT_STATUS_STYLES[request.state]
                            }`}
                          >
                            {request.state}
                          </span>
                        </div>

                        <p className="mt-1 text-[11px] text-[#78908d]">
                          Para: {request.trainerName} · {formatDate(request.date)}
                        </p>

                        {request.reason && (
                          <p className="mt-2 text-xs leading-5 text-[#52716d]">
                            {request.reason}
                          </p>
                        )}

                        {request.result && (
                          <div className="mt-2.5 rounded-lg border border-[#dce8e7] bg-white p-2.5 text-xs text-[#00645d]">
                            <strong className="block text-[11px]">
                              Resultado (
                              {request.resolvedAt
                                ? formatDate(request.resolvedAt)
                                : 'Resuelto'}
                              ):
                            </strong>
                            <span className="mt-0.5 block leading-5 text-[#315652]">
                              {request.state === 'Aplicado' &&
                              request.result.includes('->')
                                ? `Se aplicó el ajuste y se asignó la nueva rutina (${request.result}).`
                                : request.result}
                            </span>
                          </div>
                        )}

                        {isOpen && (
                          <button
                            type="button"
                            disabled={isSubmittingAdjustment}
                            onClick={() => setCancelTarget(request)}
                            className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 transition hover:text-rose-700 disabled:opacity-50"
                          >
                            <XCircle size={14} /> Cancelar solicitud
                          </button>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          </aside>
        </div>
      )}

      {cancelTarget && (
        <ConfirmDialog
          title="Cancelar solicitud de ajuste"
          message={`¿Deseas cancelar la solicitud enviada a ${cancelTarget.trainerName} para «${cancelTarget.routineName}»?`}
          confirmLabel="Sí, cancelar solicitud"
          confirmTone="danger"
          onConfirm={() => void handleConfirmCancel()}
          onCancel={() => setCancelTarget(null)}
        />
      )}

      {assignmentCancelTarget && (
        <ConfirmDialog
          title="Cancelar solicitud de asignación"
          message={`¿Deseas cancelar la solicitud de la rutina «${assignmentCancelTarget.routineName}»?`}
          confirmLabel="Sí, cancelar solicitud"
          confirmTone="danger"
          onConfirm={() => void handleConfirmAssignmentCancel()}
          onCancel={() => setAssignmentCancelTarget(null)}
        />
      )}
    </div>
  )
}

export default ClientRoutines