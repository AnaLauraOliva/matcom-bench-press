import { useRef, useState, type KeyboardEvent } from 'react'

import type { AssignRoutineInput } from '../../../application/ports/RoutineAssignmentRepository'
import type {
  ClientProgramEnrollment,
  PendingClientAssignment,
  RoutineAssignmentRequest,
} from '../../../domain/entities/ClientAssignment'
import type { RoutineSummary } from '../../../domain/entities/Routine'
import type { TrainingProgramSummary } from '../../../domain/entities/TrainingProgram'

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
}: {
  assignments: PendingClientAssignment[]
  enrollments: ClientProgramEnrollment[]
  programs: TrainingProgramSummary[]
  routines: RoutineSummary[]
  requests: RoutineAssignmentRequest[]
  onAssign: (input: AssignRoutineInput) => Promise<void>
  onReject: (requestId: number) => Promise<void>
}) {
  const [activeTab, setActiveTab] = useState<ClientListTab>('enrolled')
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const selectTab = (index: number) => {
    setActiveTab(TABS[index].id)
    tabRefs.current[index]?.focus()
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const lastIndex = TABS.length - 1
    let nextIndex: number | null = null

    if (event.key === 'ArrowRight') nextIndex = index === lastIndex ? 0 : index + 1
    if (event.key === 'ArrowLeft') nextIndex = index === 0 ? lastIndex : index - 1
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = lastIndex

    if (nextIndex !== null) {
      event.preventDefault()
      selectTab(nextIndex)
    }
  }

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Listas de clientes"
        className="scroll-area flex gap-1 overflow-x-auto border-b border-[#e3ecea]"
      >
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              tabRefs.current[index] = element
            }}
            type="button"
            role="tab"
            id={`clients-tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
            className="relative flex-none whitespace-nowrap px-4 py-3 text-sm font-semibold text-[#718783] transition after:absolute after:inset-x-0 after:bottom-0 after:h-0.75 after:rounded-t-full after:bg-transparent after:content-[''] hover:text-[#004c4c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00a699] aria-selected:text-[#004c4c] aria-selected:after:bg-[#00a699]"
          >
            {tab.label}
          </button>
        ))}
      </div>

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
