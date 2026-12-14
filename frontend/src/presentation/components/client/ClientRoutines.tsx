import { useState, type FormEvent } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  FolderPlus,
  Play,
  Send,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react'

import type { ClientProgram } from '../../../domain/entities/ClientProfile'
import type {
  AdjustmentRequestStatus,
  AvailableProgramRoutine,
  ClientRoutine,
  ClientRoutineAssignmentRequest,
  ClientRoutineAssignmentState,
  RequestRoutineAdjustmentInput,
  RoutineAdjustmentRequest,
  TrainerOption,
} from '../../../domain/entities/ClientTraining'
import { formatDate } from '../../utils/formatDate'
import ConfirmDialog from '../common/ConfirmDialog'
import CustomSelect from '../common/CustomSelect'
import ExportPdfButton from '../common/ExportPdfButton'
import { RoutineBlockCard } from './routineBlockStrategies'

type ClientRoutinesProps = {
  routines: ClientRoutine[]
  enrolledPrograms?: ClientProgram[]
  availableRoutinesByProgram?: Record<number, AvailableProgramRoutine[]>
  routineAssignmentRequests?: ClientRoutineAssignmentRequest[]
  trainersByRoutine: Record<number, TrainerOption[]>
  adjustmentRequests: RoutineAdjustmentRequest[]
  isSubmittingAdjustment: boolean
  isSubmittingRoutineRequest?: boolean
  onLoadTrainersForRoutine: (routineId: number) => Promise<TrainerOption[]>
  onLoadAvailableRoutines?: (
    programId: number,
  ) => Promise<AvailableProgramRoutine[]>
  onRequestRoutineAssignment?: (
    routineId: number,
  ) => Promise<ClientRoutineAssignmentRequest>
  onCancelRoutineAssignment?: (requestId: number) => Promise<void>
  onRequestAdjustment: (
    input: RequestRoutineAdjustmentInput,
  ) => Promise<RoutineAdjustmentRequest>
  onCancelAdjustment: (requestId: number) => Promise<RoutineAdjustmentRequest>
  onGoToSessions: () => void
}

const ADJUSTMENT_STATUS_STYLES: Record<AdjustmentRequestStatus, string> = {
  Pendiente: 'bg-amber-50 text-amber-700',
  'En revisión': 'bg-sky-50 text-sky-700',
  Aplicado: 'bg-emerald-50 text-emerald-700',
  Rechazado: 'bg-rose-50 text-rose-700',
  Cancelada: 'bg-slate-100 text-slate-600',
}

const ASSIGNMENT_BADGE_STYLES: Record<ClientRoutineAssignmentState, string> = {
  Activo: 'bg-[#004c4c] text-white',
  Inactivo: 'bg-slate-100 text-slate-600',
  Completado: 'bg-sky-50 text-sky-700',
}

/**
 * Muestra las rutinas asignadas al cliente con su estructura variable de
 * bloques, estado de asignación, solicitud de nuevas rutinas y ajustes.
 */
function ClientRoutines({
  routines,
  enrolledPrograms = [],
  availableRoutinesByProgram = {},
  routineAssignmentRequests = [],
  trainersByRoutine,
  adjustmentRequests,
  isSubmittingAdjustment,
  isSubmittingRoutineRequest = false,
  onLoadTrainersForRoutine,
  onLoadAvailableRoutines,
  onRequestRoutineAssignment,
  onCancelRoutineAssignment,
  onRequestAdjustment,
  onCancelAdjustment,
  onGoToSessions,
}: ClientRoutinesProps) {
  const [selectedRoutineId, setSelectedRoutineId] = useState<number | null>(null)
  const [trainerId, setTrainerId] = useState('')
  const [reason, setReason] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [formSuccess, setFormSuccess] = useState<string | null>(null)
  const [cancelTarget, setCancelTarget] =
    useState<RoutineAdjustmentRequest | null>(null)

  const [programIdForAssignment, setProgramIdForAssignment] = useState('')
  const [assignmentError, setAssignmentError] = useState<string | null>(null)
  const [assignmentSuccess, setAssignmentSuccess] = useState<string | null>(
    null,
  )
  const [cancelAssignmentTarget, setCancelAssignmentTarget] =
    useState<ClientRoutineAssignmentRequest | null>(null)

  const currentRoutine =
    routines.find((routine) => routine.id === selectedRoutineId) ??
    routines.find((routine) => routine.isActive) ??
    routines[0] ??
    null

  const currentAssignmentState: ClientRoutineAssignmentState =
    currentRoutine?.assignmentState ??
    (currentRoutine?.isActive ? 'Activo' : 'Inactivo')

  const isRoutineActive =
    currentRoutine !== null && currentAssignmentState === 'Activo'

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

  const activeEnrolledPrograms = enrolledPrograms.filter(
    (program) => program.state === 'Activo' && program.programActive,
  )

  const availableRoutines = programIdForAssignment
    ? availableRoutinesByProgram[Number(programIdForAssignment)] ?? []
    : []

  const handleSelectRoutine = (routineId: number) => {
    setSelectedRoutineId(routineId)
    setTrainerId('')
    setFormError(null)
    setFormSuccess(null)
    void onLoadTrainersForRoutine(routineId)
  }

  const handleSelectProgramForAssignment = (value: string) => {
    setProgramIdForAssignment(value)
    setAssignmentError(null)
    setAssignmentSuccess(null)
    if (value && onLoadAvailableRoutines) {
      void onLoadAvailableRoutines(Number(value)).catch((error) => {
        setAssignmentError(
          error instanceof Error
            ? error.message
            : 'No se pudieron cargar las rutinas disponibles.',
        )
      })
    }
  }

  const handleRequestNewAssignment = async (routine: AvailableProgramRoutine) => {
    if (!onRequestRoutineAssignment) return
    setAssignmentError(null)
    setAssignmentSuccess(null)
    try {
      await onRequestRoutineAssignment(routine.id)
      setAssignmentSuccess(
        `Solicitud de asignación enviada para «${routine.name}».`,
      )
    } catch (error) {
      setAssignmentError(
        error instanceof Error
          ? error.message
          : 'No se pudo solicitar la asignación.',
      )
    }
  }

  const handleConfirmCancelAssignment = async () => {
    if (!cancelAssignmentTarget || !onCancelRoutineAssignment) return
    setAssignmentError(null)
    setAssignmentSuccess(null)
    try {
      await onCancelRoutineAssignment(cancelAssignmentTarget.id)
      setAssignmentSuccess(
        `Solicitud para «${cancelAssignmentTarget.routineName}» cancelada.`,
      )
      setCancelAssignmentTarget(null)
    } catch (error) {
      setCancelAssignmentTarget(null)
      setAssignmentError(
        error instanceof Error
          ? error.message
          : 'No se pudo cancelar la solicitud.',
      )
    }
  }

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

  return (
    <div className="space-y-6">
      {routines.length === 0 ? (
        <section className="rounded-2xl border border-[#e3ecea] bg-white p-8 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eaf5f3] text-[#008d82]">
            <ClipboardList size={26} />
          </span>
          <h2 className="mt-4 text-lg font-bold text-[#214c48]">
            Sin rutinas asignadas todavía
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#718783]">
            Puedes solicitar una rutina aprobada de tus programas inscritos más
            abajo o esperar a que tu entrenador te asigne una.
          </p>
        </section>
      ) : (
        <>
          <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-[#214c48]">
                  Tus rutinas asignadas
                </h2>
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
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          ASSIGNMENT_BADGE_STYLES[currentAssignmentState]
                        }`}
                      >
                        {currentAssignmentState === 'Activo'
                          ? 'Activa'
                          : currentAssignmentState}
                      </span>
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
                      disabled={!isRoutineActive}
                      title={
                        isRoutineActive
                          ? undefined
                          : 'Solo puedes registrar sesiones en rutinas activas'
                      }
                      onClick={onGoToSessions}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#004c4c] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#00645d] disabled:cursor-not-allowed disabled:opacity-50"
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

                  {!isRoutineActive && (
                    <p className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700">
                      Esta rutina figura en estado {currentAssignmentState}. Solo
                      las rutinas activas admiten solicitudes de ajuste.
                    </p>
                  )}

                  {isRoutineActive && hasOpenRequestForRoutine && (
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
                          !isRoutineActive ||
                          eligibleTrainers.length === 0 ||
                          hasOpenRequestForRoutine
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
                        disabled={!isRoutineActive || hasOpenRequestForRoutine}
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
                        !isRoutineActive ||
                        isSubmittingAdjustment ||
                        !trainerId ||
                        hasOpenRequestForRoutine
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
                              Para: {request.trainerName} ·{' '}
                              {formatDate(request.date)}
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
        </>
      )}

      {/* Solicitud de asignación de nuevas rutinas de programas inscritos */}
      {(activeEnrolledPrograms.length > 0 ||
        routineAssignmentRequests.length > 0) && (
        <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6 print:hidden">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-[#eaf5f3] text-[#008d82]">
                <FolderPlus size={19} />
              </span>
              <div>
                <h3 className="font-bold text-[#214c48]">
                  Solicitar nueva rutina de tus programas
                </h3>
                <p className="mt-0.5 text-xs text-[#91a29f]">
                  Explora rutinas aprobadas aún no asignadas en tus programas
                  activos
                </p>
              </div>
            </div>

            {activeEnrolledPrograms.length > 0 && (
              <div className="w-full sm:w-72">
                <CustomSelect
                  value={programIdForAssignment}
                  placeholder="Elige uno de tus programas"
                  ariaLabel="Programa para buscar rutinas disponibles"
                  options={activeEnrolledPrograms.map((program) => ({
                    value: String(program.programId),
                    label: program.programName,
                  }))}
                  onChange={handleSelectProgramForAssignment}
                />
              </div>
            )}
          </div>

          {assignmentError && (
            <p
              role="alert"
              className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {assignmentError}
            </p>
          )}

          {assignmentSuccess && (
            <p
              role="status"
              className="mb-4 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
            >
              <CheckCircle2 size={15} className="shrink-0" />
              {assignmentSuccess}
            </p>
          )}

          {programIdForAssignment && (
            <div className="mb-5">
              {availableRoutines.length === 0 ? (
                <p className="rounded-xl bg-[#f8fbfa] p-4 text-xs text-[#718783]">
                  No hay rutinas aprobadas sin asignar en este programa.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {availableRoutines.map((routine) => {
                    const alreadyRequested = routineAssignmentRequests.some(
                      (req) => req.routineId === routine.id,
                    )
                    return (
                      <article
                        key={routine.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-4"
                      >
                        <div>
                          <h4 className="text-sm font-bold text-[#214c48]">
                            {routine.name}
                          </h4>
                          <p className="mt-1 text-xs text-[#78908d]">
                            {routine.creatorName} · {formatDate(routine.date)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={
                            alreadyRequested || isSubmittingRoutineRequest
                          }
                          onClick={() =>
                            void handleRequestNewAssignment(routine)
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#008d82] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#00776e] disabled:opacity-55"
                        >
                          <Send size={13} />
                          {alreadyRequested
                            ? 'Solicitud pendiente'
                            : 'Solicitar asignación'}
                        </button>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {routineAssignmentRequests.length > 0 && (
            <div className="border-t border-[#edf2f1] pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#8aa09d]">
                Solicitudes de asignación pendientes
              </h4>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {routineAssignmentRequests.map((req) => (
                  <article
                    key={req.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#edf2f1] bg-[#f8fbfa] p-3.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#214c48]">
                        {req.routineName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#78908d]">
                        {req.type} · {formatDate(req.date)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isSubmittingRoutineRequest}
                      onClick={() => setCancelAssignmentTarget(req)}
                      className="text-xs font-bold text-rose-600 hover:text-rose-700"
                    >
                      Cancelar
                    </button>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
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

      {cancelAssignmentTarget && (
        <ConfirmDialog
          title="Cancelar solicitud de asignación"
          message={`¿Deseas cancelar tu solicitud de asignación para «${cancelAssignmentTarget.routineName}»?`}
          confirmLabel="Sí, cancelar"
          confirmTone="danger"
          onConfirm={() => void handleConfirmCancelAssignment()}
          onCancel={() => setCancelAssignmentTarget(null)}
        />
      )}
    </div>
  )
}

export default ClientRoutines