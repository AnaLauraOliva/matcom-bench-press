import { useState } from 'react'

import type { AssignRoutineInput } from '../../../../application/ports/RoutineAssignmentRepository'
import type {
  ClientProgramEnrollment,
  PendingClientAssignment,
  RoutineAssignmentRequest,
} from '../../../../domain/entities/ClientAssignment'
import type { RoutineSummary } from '../../../../domain/entities/Routine'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'

import SectionTabs from '../../common/SectionTabs'
import EnrolledClientsSection from './EnrolledClientsSection'
import PendingClientsSection from './PendingClientsSection'
import RoutineRequestsSection from './RoutineRequestsSection'

const TABS = [
  { id: 'enrolled', label: 'Inscritos' },
  { id: 'pending', label: 'Inscripciones sin rutina' },
  { id: 'requests', label: 'Solicitudes de rutina' },
] as const

type ClientListTab = (typeof TABS)[number]['id']

/**
 * Agrupa la gestión de clientes en tres subsecciones con pestañas: inscritos
 * con rutina, inscripciones sin rutina y solicitudes de una rutina concreta.
 */
function ClientsSection({
  assignments,
  enrollments,
  programs,
  routines,
  requests,
  onAssign,
  onReject,
  onViewProgress,
}: {
  assignments: PendingClientAssignment[]
  enrollments: ClientProgramEnrollment[]
  programs: TrainingProgramSummary[]
  routines: RoutineSummary[]
  requests: RoutineAssignmentRequest[]
  onAssign: (input: AssignRoutineInput) => Promise<void>
  onReject: (requestId: number) => Promise<void>
  onViewProgress: (clientId: number, programId: number, routineId: number) => void
}) {
  const [activeTab, setActiveTab] = useState<ClientListTab>('enrolled')

  return (
    <div className="space-y-6">
      <SectionTabs
        tabs={TABS}
        activeId={activeTab}
        ariaLabel="Listas de clientes"
        idPrefix="clients"
        onChange={setActiveTab}
      />

      <div
        role="tabpanel"
        id="clients-panel-enrolled"
        aria-labelledby="clients-tab-enrolled"
        hidden={activeTab !== 'enrolled'}
      >
        <EnrolledClientsSection
          enrollments={enrollments}
          programs={programs}
          routines={routines}
          onViewProgress={onViewProgress}
        />
      </div>

      <div
        role="tabpanel"
        id="clients-panel-pending"
        aria-labelledby="clients-tab-pending"
        hidden={activeTab !== 'pending'}
      >
        <PendingClientsSection
          assignments={assignments}
          programs={programs}
          routines={routines}
          onAssign={onAssign}
        />
      </div>

      <div
        role="tabpanel"
        id="clients-panel-requests"
        aria-labelledby="clients-tab-requests"
        hidden={activeTab !== 'requests'}
      >
        <RoutineRequestsSection
          requests={requests}
          enrollments={enrollments}
          programs={programs}
          routines={routines}
          onAssign={onAssign}
          onReject={onReject}
        />
      </div>
    </div>
  )
}

export default ClientsSection
