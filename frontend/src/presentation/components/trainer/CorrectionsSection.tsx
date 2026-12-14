import { useState } from 'react'

import type { ClientProgramEnrollment } from '../../../domain/entities/ClientAssignment'
import type { Exercise } from '../../../domain/entities/Exercise'
import type { RoutineAdjustmentRequest } from '../../../domain/entities/RoutineAdjustmentRequest'
import type { RoutineSummary } from '../../../domain/entities/Routine'
import type { TrainingProgramSummary } from '../../../domain/entities/TrainingProgram'

import SectionTabs from '../common/SectionTabs'
import AdjustmentRequestsSection from './AdjustmentRequestsSection'
import RejectedRoutinesSection from './RejectedRoutinesSection'

const TABS = [
  { id: 'rejected', label: 'Rutinas rechazadas' },
  { id: 'adjustments', label: 'Solicitudes de ajuste' },
] as const

type CorrectionTab = (typeof TABS)[number]['id']

/**
 * Reúne las correcciones pendientes del entrenador: rutinas rechazadas por un
 * jefe de sala y solicitudes de ajuste hechas por sus clientes.
 */
function CorrectionsSection({
  routines,
  creatorId,
  requests,
  enrollments,
  programs,
  exercises,
  onCorrect,
}: {
  routines: RoutineSummary[]
  creatorId: number
  requests: RoutineAdjustmentRequest[]
  enrollments: ClientProgramEnrollment[]
  programs: TrainingProgramSummary[]
  exercises: Exercise[]
  /** Se invoca cuando el entrenador termina de corregir una rutina rechazada. */
  onCorrect?: () => void
}) {
  const [activeTab, setActiveTab] = useState<CorrectionTab>('rejected')

  return (
    <div className="space-y-6">
      <SectionTabs
        tabs={TABS}
        activeId={activeTab}
        ariaLabel="Listas de correcciones"
        idPrefix="corrections"
        onChange={setActiveTab}
      />

      <div
        role="tabpanel"
        id="corrections-panel-rejected"
        aria-labelledby="corrections-tab-rejected"
        hidden={activeTab !== 'rejected'}
      >
        <RejectedRoutinesSection
          routines={routines}
          creatorId={creatorId}
          exercises={exercises}
          programs={programs}
          onCorrect={onCorrect}
        />
      </div>

      <div
        role="tabpanel"
        id="corrections-panel-adjustments"
        aria-labelledby="corrections-tab-adjustments"
        hidden={activeTab !== 'adjustments'}
      >
        <AdjustmentRequestsSection
          requests={requests}
          enrollments={enrollments}
          programs={programs}
          routines={routines}
          exercises={exercises}
          onAdjusted={onCorrect}
        />
      </div>
    </div>
  )
}

export default CorrectionsSection
