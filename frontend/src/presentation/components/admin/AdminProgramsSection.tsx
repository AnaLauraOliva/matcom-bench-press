import { useEffect, useMemo, useState } from 'react'
import { KeyRound, Pencil, Plus, UserPlus } from 'lucide-react'

import type { AdminUser } from '../../../domain/entities/AdminUser'
import type { ProgramEnrollmentRequest } from '../../../domain/entities/ClientProfile'
import type { MuscleGroup } from '../../../domain/entities/Exercise'
import type {
  CreateProgramInput,
  TrainingProgramSummary,
  UpdateProgramInput,
} from '../../../domain/entities/TrainingProgram'
import { GetAdminUsers } from '../../../application/use-cases/admin/GetAdminUsers'
import { GetMuscleGroups } from '../../../application/use-cases/exercises/GetMuscleGroups'
import { GetPrograms } from '../../../application/use-cases/programs/GetPrograms'
import {
  AdminEnrollClient,
  CreateProgram,
  GetAdminEnrollmentRequests,
  GetProgramMuscleGroups,
  RejectAdminEnrollmentRequest,
  SetTrainerProgramPermissions,
  UpdateProgram,
} from '../../../application/use-cases/programs/ManageProgramUseCases'
import { createAdminUserRepository } from '../../../infrastructure/repositories/admin/adminUserRepositoryFactory'
import { createExerciseRepository } from '../../../infrastructure/repositories/exercises/exerciseRepositoryFactory'
import { createProgramRepository } from '../../../infrastructure/repositories/programs/programRepositoryFactory'
import ScrollArea from '../common/ScrollArea'
import SearchField from '../common/SearchField'
import SectionCard from '../common/SectionCard'
import SectionTabs from '../common/SectionTabs'
import EnrollClientDialog from './EnrollClientDialog'
import PermissionsDialog from './PermissionsDialog'
import ProgramFormDialog from './ProgramFormDialog'

const programRepository = createProgramRepository()
const userRepository = createAdminUserRepository()
const exerciseRepository = createExerciseRepository()

const getPrograms = new GetPrograms(programRepository)
const getUsers = new GetAdminUsers(userRepository)
const getMuscleGroups = new GetMuscleGroups(exerciseRepository)
const getProgramMuscleGroups = new GetProgramMuscleGroups(programRepository)
const createProgramUseCase = new CreateProgram(programRepository)
const updateProgramUseCase = new UpdateProgram(programRepository)
const setPermissionsUseCase = new SetTrainerProgramPermissions(programRepository)
const enrollClientUseCase = new AdminEnrollClient(programRepository)
const getRequestsUseCase = new GetAdminEnrollmentRequests(programRepository)
const rejectRequestUseCase = new RejectAdminEnrollmentRequest(programRepository)

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

function labelType(type: ProgramEnrollmentRequest['type']): string {
  switch (type) {
    case 'ASIGNAR':
      return 'Inscripción'
    case 'REASIGNAR':
      return 'Reasignación'
    case 'DESASIGNAR':
      return 'Baja'
  }
}

const TABS = [
  { id: 'programs', label: 'Programas de entrenamiento' },
  { id: 'requests', label: 'Solicitudes pendientes' },
] as const

type ProgramsTab = (typeof TABS)[number]['id']

/** Panel de administración de programas, permisos e inscripciones. */
function AdminProgramsSection() {
  const [activeTab, setActiveTab] = useState<ProgramsTab>('programs')
  const [programs, setPrograms] = useState<TrainingProgramSummary[]>([])
  const [requests, setRequests] = useState<ProgramEnrollmentRequest[]>([])
  const [trainers, setTrainers] = useState<AdminUser[]>([])
  const [clients, setClients] = useState<AdminUser[]>([])
  const [muscleGroups, setMuscleGroups] = useState<MuscleGroup[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editingProgram, setEditingProgram] =
    useState<TrainingProgramSummary | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [permissionsProgram, setPermissionsProgram] =
    useState<TrainingProgramSummary | null>(null)
  const [permissionsError, setPermissionsError] = useState<string | null>(null)
  const [isSavingPermissions, setIsSavingPermissions] = useState(false)

  const [enrollProgram, setEnrollProgram] =
    useState<TrainingProgramSummary | null>(null)
  const [enrollError, setEnrollError] = useState<string | null>(null)
  const [isEnrolling, setIsEnrolling] = useState(false)
  const [busyRequestId, setBusyRequestId] = useState<number | null>(null)

  useEffect(() => {
    let isActive = true

    Promise.all([
      getPrograms.execute(),
      getRequestsUseCase.execute(),
      getUsers.execute(),
      getMuscleGroups.execute(),
    ])
      .then(([loadedPrograms, loadedRequests, loadedUsers, groups]) => {
        if (!isActive) return
        setPrograms(loadedPrograms)
        setRequests(loadedRequests)
        setTrainers(
          loadedUsers.filter(
            (user) =>
              user.role === 'TRAINER' || user.role === 'HEAD_TRAINER',
          ),
        )
        setClients(loadedUsers.filter((user) => user.role === 'CLIENT'))
        setMuscleGroups(groups)
        setLoadError(null)
      })
      .catch((error: unknown) => {
        if (!isActive) return
        setLoadError(describeError(error, 'No se pudo cargar la gestión de programas.'))
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [])

  const filteredPrograms = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('es')
    if (!term) return programs
    return programs.filter((program) =>
      [program.name, program.objective, program.description].some((value) =>
        value.toLocaleLowerCase('es').includes(term),
      ),
    )
  }, [programs, search])

  function openCreateDialog() {
    setEditingProgram(null)
    setFormError(null)
    setActionSuccess(null)
    setActionError(null)
    setFormOpen(true)
  }

  async function openEditDialog(program: TrainingProgramSummary) {
    setFormError(null)
    setActionSuccess(null)
    setActionError(null)

    try {
      const groups = await getProgramMuscleGroups.execute(program.id)
      setEditingProgram({ ...program, muscleGroups: groups })
    } catch (error) {
      setEditingProgram(program)
      setFormError(
        describeError(error, 'No se pudieron cargar los grupos musculares del programa.'),
      )
    }
    setFormOpen(true)
  }

  async function handleSaveProgram(input: CreateProgramInput | UpdateProgramInput) {
    setIsSaving(true)
    setFormError(null)

    try {
      if (editingProgram) {
        const updated = await updateProgramUseCase.execute(
          editingProgram.id,
          input as UpdateProgramInput,
        )
        setPrograms((current) =>
          current.map((program) =>
            program.id === updated.id ? updated : program,
          ),
        )
        setActionSuccess(`Programa «${updated.name}» actualizado correctamente.`)
      } else {
        const created = await createProgramUseCase.execute(
          input as CreateProgramInput,
        )
        setPrograms((current) => [...current, created])
        setActionSuccess(`Programa «${created.name}» creado correctamente.`)
      }
      setFormOpen(false)
    } catch (error) {
      setFormError(describeError(error, 'No se pudo guardar el programa.'))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSavePermissions(input: {
    programId: number
    trainerId: number
    canGenerate: boolean
    canValidate: boolean
  }) {
    setIsSavingPermissions(true)
    setPermissionsError(null)

    try {
      await setPermissionsUseCase.execute(input)
      const trainer = trainers.find((item) => item.idUser === input.trainerId)
      setPermissionsProgram(null)
      setActionSuccess(
        `Permisos de ${trainer?.name ?? 'entrenador'} actualizados correctamente.`,
      )
    } catch (error) {
      setPermissionsError(
        describeError(error, 'No se pudieron actualizar los permisos.'),
      )
    } finally {
      setIsSavingPermissions(false)
    }
  }

  async function handleEnrollClient(input: {
    programId: number
    clientId: number
    state?: 'Activo' | 'Inactivo' | 'Completado'
  }) {
    setIsEnrolling(true)
    setEnrollError(null)

    try {
      await enrollClientUseCase.execute(input)
      const client = clients.find((item) => item.idUser === input.clientId)
      setRequests((current) =>
        current.filter(
          (request) =>
            !(
              request.clientId === input.clientId &&
              request.programId === input.programId
            ),
        ),
      )
      setEnrollProgram(null)
      setActionSuccess(
        `Inscripción de ${client?.name ?? 'cliente'} registrada correctamente.`,
      )
    } catch (error) {
      setEnrollError(describeError(error, 'No se pudo inscribir al cliente.'))
    } finally {
      setIsEnrolling(false)
    }
  }

  async function handleAcceptRequest(request: ProgramEnrollmentRequest) {
    setBusyRequestId(request.id)
    setActionError(null)

    try {
      await enrollClientUseCase.execute({
        programId: request.programId,
        clientId: request.clientId,
        ...(request.type === 'DESASIGNAR' ? { state: 'Inactivo' as const } : {}),
      })
      setRequests((current) => current.filter((item) => item.id !== request.id))
      setActionSuccess(
        `Solicitud de ${request.clientName} aprobada correctamente.`,
      )
    } catch (error) {
      setActionError(
        describeError(error, 'No se pudo aprobar la solicitud.'),
      )
    } finally {
      setBusyRequestId(null)
    }
  }

  async function handleRejectRequest(request: ProgramEnrollmentRequest) {
    setBusyRequestId(request.id)
    setActionError(null)

    try {
      await rejectRequestUseCase.execute(request.id)
      setRequests((current) => current.filter((item) => item.id !== request.id))
      setActionSuccess(
        `Solicitud de ${request.clientName} rechazada correctamente.`,
      )
    } catch (error) {
      setActionError(
        describeError(error, 'No se pudo rechazar la solicitud.'),
      )
    } finally {
      setBusyRequestId(null)
    }
  }

  return (
    <div className="space-y-5">
      <SectionTabs
        tabs={TABS}
        activeId={activeTab}
        ariaLabel="Secciones de programas"
        idPrefix="programs"
        onChange={setActiveTab}
      />

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {loadError}
        </div>
      )}
      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"
        >
          {actionSuccess}
        </div>
      )}

      <div
        role="tabpanel"
        id="programs-panel-programs"
        aria-labelledby="programs-tab-programs"
        hidden={activeTab !== 'programs'}
      >
        <SectionCard>
          <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-[#214c48]">
                Programas de entrenamiento
              </h2>
              <p className="mt-1 text-xs text-[#91a29f]">
                {programs.length}{' '}
                {programs.length === 1
                  ? 'programa registrado'
                  : 'programas registrados'}
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateDialog}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#004c4c] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#00645d]"
            >
              <Plus size={16} />
              Nuevo programa
            </button>
          </div>

          <div className="mb-4">
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Buscar programa"
              ariaLabel="Buscar programa"
            />
          </div>

          {isLoading ? (
          <p className="py-10 text-center text-sm text-[#829693]">
            Cargando programas…
          </p>
        ) : programs.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#829693]">
            No hay programas registrados.
          </p>
        ) : filteredPrograms.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#829693]">
            No hay programas que coincidan con la búsqueda.
          </p>
        ) : (
          <ScrollArea
            className="max-h-100 overflow-auto"
            role="region"
            aria-label="Listado de programas"
            tabIndex={0}
          >
            <table
              aria-label="Programas registrados"
              className="w-full min-w-225 border-collapse text-left text-sm"
            >
              <thead>
                <tr className="border-b border-[#e3ecea] text-xs uppercase tracking-wide text-[#7b928e]">
                  <th scope="col" className="px-3 py-3 font-semibold">Programa</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Objetivo</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Estado</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Inscritos</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredPrograms.map((program) => (
                  <tr
                    key={program.id}
                    className="border-b border-[#eef3f2] last:border-0"
                  >
                    <td className="px-3 py-4 font-bold text-[#214c48]">
                      {program.name}
                    </td>
                    <td className="px-3 py-4 text-[#52716d]">{program.objective}</td>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${program.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                      >
                        {program.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-3 py-4 text-[#52716d]">
                      {program.enrolledClientsCount}
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void openEditDialog(program)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce8e7] px-3 py-2 text-xs font-bold text-[#315652] transition hover:bg-[#f4f8f7]"
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPermissionsProgram(program)
                            setPermissionsError(null)
                            setActionError(null)
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#cde0dd] bg-[#eaf5f3] px-3 py-2 text-xs font-bold text-[#00645d] transition hover:bg-[#d7ece8]"
                        >
                          <KeyRound size={14} />
                          Permisos
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEnrollProgram(program)
                            setEnrollError(null)
                            setActionError(null)
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#cde0dd] bg-[#eaf5f3] px-3 py-2 text-xs font-bold text-[#00645d] transition hover:bg-[#d7ece8]"
                        >
                          <UserPlus size={14} />
                          Inscribir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        )}
        </SectionCard>
      </div>

      <div
        role="tabpanel"
        id="programs-panel-requests"
        aria-labelledby="programs-tab-requests"
        hidden={activeTab !== 'requests'}
      >
        <SectionCard>
          <div className="mb-4">
          <h2 className="font-bold text-[#214c48]">
            Solicitudes pendientes de inscripción
          </h2>
          <p className="mt-1 text-xs text-[#91a29f]">
            Aprueba o rechaza las solicitudes enviadas por los clientes.
          </p>
        </div>

        {requests.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#829693]">
            No hay solicitudes pendientes.
          </p>
        ) : (
          <ScrollArea
            className="max-h-100 overflow-auto"
            role="region"
            aria-label="Listado de solicitudes pendientes"
            tabIndex={0}
          >
            <table
              aria-label="Solicitudes pendientes de inscripción"
              className="w-full min-w-190 border-collapse text-left text-sm"
            >
              <thead>
                <tr className="border-b border-[#e3ecea] text-xs uppercase tracking-wide text-[#7b928e]">
                  <th scope="col" className="px-3 py-3 font-semibold">Cliente</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Programa</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Tipo</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Fecha</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr
                    key={request.id}
                    className="border-b border-[#eef3f2] last:border-0"
                  >
                    <td className="px-3 py-4 font-semibold text-[#315652]">
                      {request.clientName}
                    </td>
                    <td className="px-3 py-4 text-[#52716d]">{request.programName}</td>
                    <td className="px-3 py-4 text-[#52716d]">
                      {labelType(request.type)}
                    </td>
                    <td className="px-3 py-4 text-[#7b928e]">{request.date}</td>
                    <td className="px-3 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyRequestId === request.id}
                          onClick={() => void handleAcceptRequest(request)}
                          className="rounded-lg bg-[#00645d] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#004c4c] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Aprobar
                        </button>
                        <button
                          type="button"
                          disabled={busyRequestId === request.id}
                          onClick={() => void handleRejectRequest(request)}
                          className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Rechazar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        )}
        </SectionCard>
      </div>

      {formOpen && (
        <ProgramFormDialog
          program={editingProgram}
          muscleGroups={muscleGroups}
          isSubmitting={isSaving}
          errorMessage={formError}
          onSave={handleSaveProgram}
          onClose={() => setFormOpen(false)}
        />
      )}

      {permissionsProgram && (
        <PermissionsDialog
          program={permissionsProgram}
          trainers={trainers}
          isSubmitting={isSavingPermissions}
          errorMessage={permissionsError}
          onSave={handleSavePermissions}
          onClose={() => setPermissionsProgram(null)}
        />
      )}

      {enrollProgram && (
        <EnrollClientDialog
          program={enrollProgram}
          clients={clients}
          isSubmitting={isEnrolling}
          errorMessage={enrollError}
          onSave={handleEnrollClient}
          onClose={() => setEnrollProgram(null)}
        />
      )}
    </div>
  )
}

export default AdminProgramsSection
