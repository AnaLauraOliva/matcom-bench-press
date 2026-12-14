import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type {
  AvailableProgramRoutine,
  ClientRoutine,
  ClientRoutineAssignmentRequest,
  RoutineAdjustmentRequest,
  TrainerOption,
} from '../../../domain/entities/ClientTraining'
import ClientRoutines from './ClientRoutines'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const ROUTINES: ClientRoutine[] = [
  {
    id: 1,
    name: 'Fuerza cuerpo completo',
    date: '2026-10-12',
    idCreator: 6,
    creatorName: 'Satoru Gojo',
    creatorSpecialty: 'Fuerza',
    programNames: ['Hipertrofia inicial'],
    validationStatus: 'Aprobada',
    hasStructure: true,
    assignmentState: 'Activo',
    isActive: true,
    assignmentState: 'Activo',
    blocks: [
      {
        type: 'Circuito',
        order: 1,
        duration: null,
        repetitions: 3,
        rest: 60,
        exercises: [],
        blocks: [
          {
            type: 'Serie',
            order: 1,
            duration: null,
            repetitions: null,
            rest: 30,
            exercises: [
              {
                exerciseId: 1,
                exerciseName: 'Press de banca',
                order: 1,
                sets: 4,
                repetitions: 8,
                time: null,
                intensity: 'Alto',
              },
            ],
            blocks: [],
          },
        ],
      },
    ],
  },
  {
    id: 2,
    name: 'Resistencia básica',
    date: '2026-10-13',
    idCreator: 7,
    creatorName: 'Anthony Stark',
    creatorSpecialty: 'Cardio',
    programNames: ['Resistencia general'],
    validationStatus: 'Aprobada',
    hasStructure: true,
    assignmentState: 'Completado',
    isActive: false,
    assignmentState: 'Completado',
    blocks: [],
  },
]

const TRAINERS: Record<number, TrainerOption[]> = {
  1: [
    {
      trainerId: 7,
      name: 'Anthony Stark',
      specialty: 'Acondicionamiento físico',
      isHeadTrainer: false,
    },
  ],
}

const AVAILABLE_ROUTINES: Record<number, AvailableProgramRoutine[]> = {
  1: [
    {
      id: 4,
      name: 'Fuerza tren inferior',
      date: '2026-12-09',
      creatorName: 'Satoru Gojo',
      programNames: ['Hipertrofia inicial'],
    },
  ],
}

describe('ClientRoutines', () => {
  it('muestra estado de asignación, bloques anidados y permite enviar solicitud de ajuste', async () => {
    const onRequestAdjustment = vi.fn().mockResolvedValue({
      id: 10,
      clientId: 9,
      clientName: 'Light',
      trainerId: 7,
      trainerName: 'Anthony Stark',
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      reason: 'Bajar carga',
      result: null,
      state: 'Pendiente',
      date: '2026-12-12',
      resolvedAt: null,
    } satisfies RoutineAdjustmentRequest)

    render(
      <ClientRoutines
        routines={ROUTINES}
        trainersByRoutine={TRAINERS}
        adjustmentRequests={[]}
        isSubmittingAdjustment={false}
        onLoadTrainersForRoutine={vi.fn()}
        onRequestAdjustment={onRequestAdjustment}
        onCancelAdjustment={vi.fn()}
        onGoToSessions={vi.fn()}
      />,
    )

    expect(screen.getByText('Circuito · Bloque 1')).toBeInTheDocument()
    expect(screen.getByText('Press de banca')).toBeInTheDocument()
    expect(screen.getByText('Activa')).toBeInTheDocument()

    // Formulario de ajuste
    fireEvent.click(screen.getByText('Selecciona un entrenador'))
    fireEvent.click(screen.getByRole('option', { name: /Anthony Stark/i }))
    fireEvent.change(screen.getByPlaceholderText(/Siento demasiada carga/i), {
      target: { value: 'Bajar carga' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Enviar solicitud/i }))

    await waitFor(() => {
      expect(onRequestAdjustment).toHaveBeenCalledWith({
        routineId: 1,
        trainerId: 7,
        reason: 'Bajar carga',
      })
    })
  })

  it('permite solicitar una nueva rutina aprobada de sus programas activos', async () => {
    const onRequestRoutineAssignment = vi.fn().mockResolvedValue({
      id: 201,
      clientId: 9,
      clientName: 'Light',
      routineId: 4,
      routineName: 'Fuerza tren inferior',
      date: '2026-12-14',
      type: 'ASIGNAR',
    } satisfies ClientRoutineAssignmentRequest)

    render(
      <ClientRoutines
        routines={ROUTINES}
        enrolledPrograms={[
          {
            programId: 1,
            programName: 'Hipertrofia inicial',
            programObjective: 'Fuerza',
            programActive: true,
            state: 'Activo',
            registrationDate: '2026-10-01',
          },
        ]}
        availableRoutinesByProgram={AVAILABLE_ROUTINES}
        routineAssignmentRequests={[]}
        trainersByRoutine={TRAINERS}
        adjustmentRequests={[]}
        isSubmittingAdjustment={false}
        onLoadTrainersForRoutine={vi.fn()}
        onLoadAvailableRoutines={vi.fn().mockResolvedValue(AVAILABLE_ROUTINES[1])}
        onRequestRoutineAssignment={onRequestRoutineAssignment}
        onCancelRoutineAssignment={vi.fn()}
        onRequestAdjustment={vi.fn()}
        onCancelAdjustment={vi.fn()}
        onGoToSessions={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByText('Elige uno de tus programas'))
    fireEvent.click(screen.getByRole('option', { name: 'Hipertrofia inicial' }))

    expect(screen.getByText('Fuerza tren inferior')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Solicitar asignación/i }))

    await waitFor(() => {
      expect(onRequestRoutineAssignment).toHaveBeenCalledWith(4)
    })
  })

  it('muestra el estado real y deshabilita ajuste y ejecución si la rutina no está activa', () => {
    render(
      <ClientRoutines
        routines={[ROUTINES[1]]}
        trainersByRoutine={TRAINERS}
        adjustmentRequests={[]}
        isSubmittingAdjustment={false}
        onLoadTrainersForRoutine={vi.fn()}
        onRequestAdjustment={vi.fn()}
        onCancelAdjustment={vi.fn()}
        onGoToSessions={vi.fn()}
      />,
    )

    expect(screen.getByText('Completado')).toBeInTheDocument()
    expect(screen.getByText(/Esta rutina no está activa/i)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Registrar ejecución/i }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: /Enviar solicitud/i }),
    ).toBeDisabled()
  })
})