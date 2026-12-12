import { describe, expect, it } from 'vitest'

import {
  summarizeClientActivity,
  type ClientRoutineOverview,
  type ClientWaitingEnrollment,
} from './TrainerDashboard'

describe('summarizeClientActivity', () => {
  const clients: ClientRoutineOverview[] = [
    {
      clientId: 1,
      routines: [{ idCreator: 6, assignmentState: 'Activo', programNames: ['Fuerza'] }],
    },
    {
      clientId: 2,
      routines: [{ idCreator: 6, assignmentState: 'Inactivo', programNames: ['Fuerza'] }],
    },
    {
      clientId: 3,
      routines: [{ idCreator: 7, assignmentState: 'Activo', programNames: ['Cardio'] }],
    },
    { clientId: 4, routines: [] },
  ]

  const enrollments: ClientWaitingEnrollment[] = [
    { clientId: 1, programName: 'Fuerza' },
    { clientId: 2, programName: 'Fuerza' },
    { clientId: 3, programName: 'Fuerza' },
    { clientId: 4, programName: 'Fuerza' },
  ]

  it('cuenta una vez al cliente con rutinas activas del entrenador', () => {
    const summary = summarizeClientActivity(clients, [], [], 6)

    expect(summary.activeClientsInRoutines).toBe(1)
  })

  it('solo espera quien no tiene rutina para el programa inscrito', () => {
    const summary = summarizeClientActivity(clients, enrollments, [3, 9], 6)

    expect(summary.waitingClients).toBe(3)
  })

  it('devuelve ceros sin clientes ni solicitudes', () => {
    expect(summarizeClientActivity([], [], [], 6)).toEqual({
      activeClientsInRoutines: 0,
      waitingClients: 0,
    })
  })
})
