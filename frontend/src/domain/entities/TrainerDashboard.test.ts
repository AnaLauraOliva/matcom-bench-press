import { describe, expect, it } from 'vitest'

import type { ClientProgramEnrollment } from './ClientAssignment'
import { summarizeClientActivity } from './TrainerDashboard'

const TRAINER_ID = 6

function enrollment(
  overrides: Partial<ClientProgramEnrollment> & Pick<ClientProgramEnrollment, 'clientId'>,
): ClientProgramEnrollment {
  return {
    clientName: '',
    locationName: 'Sede Centro',
    programId: 1,
    programName: 'Fuerza',
    enrollmentDate: '2026-10-01T00:00:00.000Z',
    state: 'Activo',
    routines: [],
    ...overrides,
  }
}

describe('summarizeClientActivity', () => {
  it('cuenta una vez al cliente con rutinas activas del entrenador', () => {
    const summary = summarizeClientActivity(
      [
        enrollment({
          clientId: 1,
          routines: [
            { id: 1, idCreator: TRAINER_ID, assignmentState: 'Activo' },
          ],
        }),
        enrollment({
          clientId: 1,
          programId: 2,
          programName: 'Cardio',
          routines: [
            { id: 2, idCreator: TRAINER_ID, assignmentState: 'Activo' },
          ],
        }),
        enrollment({
          clientId: 2,
          routines: [
            { id: 3, idCreator: TRAINER_ID, assignmentState: 'Inactivo' },
          ],
        }),
        enrollment({
          clientId: 3,
          routines: [
            { id: 4, idCreator: 7, assignmentState: 'Activo' },
          ],
        }),
      ],
      [],
      TRAINER_ID,
    )

    expect(summary.activeClientsInRoutines).toBe(1)
  })

  it('solo espera quien no tiene rutina para el programa inscrito', () => {
    const summary = summarizeClientActivity(
      [
        enrollment({
          clientId: 1,
          routines: [
            { id: 1, idCreator: TRAINER_ID, assignmentState: 'Activo' },
          ],
        }),
        enrollment({ clientId: 2, state: 'Inactivo' }),
        enrollment({ clientId: 3 }),
        enrollment({ clientId: 4 }),
      ],
      [4, 9],
      TRAINER_ID,
    )

    expect(summary.waitingClients).toBe(3)
  })

  it('devuelve ceros sin clientes ni solicitudes', () => {
    expect(summarizeClientActivity([], [], TRAINER_ID)).toEqual({
      activeClientsInRoutines: 0,
      waitingClients: 0,
    })
  })
})
