import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ClientProgram } from '../../../domain/entities/ClientProfile'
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
  2: [
    {
      trainerId: 8,
      name: 'Escanor Lion',
      specialty: 'Movilidad',
      isHeadTrainer: false,
    },
  ],
}

const ENROLLED_PROGRAMS: ClientProgram[] = [
  {
    programId: 3,
    programName: 'Movilidad y Bienestar',
    programObjective: 'Mejorar postura',
    programActive: true,
    state: 'Activo',
    registrationDate: '2026-10-01',
  },
]

const AVAILABLE_ROUTINES: AvailableProgramRoutine[] = [
  { id: 4, name: 'Movilidad inicial', programId: 3, programName: 'Movilidad y Bienestar' },
]

const ASSIGNMENT_REQUEST: ClientRoutineAssignmentRequest = {
  id: 5,
  clientId: 9,
  clientName: 'Light Yagami',
  routineId: 4,
  routineName: 'Movilidad inicial',
  date: '2026-10-16',
  type: 'ASIGNAR',
}

describe('ClientRoutines', () => {
  it('renderiza bloques anidados, exporta la rutina a PDF y envía solicitud de ajuste', async () => {
    const onLoadTrainersForRoutine = vi.fn().mockResolvedValue(TRAINERS[2])
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {})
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
        onLoadTrainersForRoutine={onLoadTrainersForRoutine}
        onRequestAdjustment={onRequestAdjustment}
        onCancelAdjustment={vi.fn()}
        onGoToSessions={vi.fn()}
      />,
    )

    expect(screen.getByText('Circuito · Bloque 1')).toBeInTheDocument()
    expect(screen.getByText('Serie · Bloque 1')).toBeInTheDocument()
    expect(screen.getByText('Press de banca')).toBeInTheDocument()

    // Exportar rutina a PDF.
    fireEvent.click(
      screen.getByRole('button', { name: /Exportar rutina a PDF/i }),
    )
    expect(printSpy).toHaveBeenCalledTimes(1)

    // Solicitud de ajuste.
    fireEvent.click(screen.getByText('Selecciona un entrenador'))
    fireEvent.click(screen.getByRole('option', { name: /Anthony Stark/i }))
    fireEvent.change(
      screen.getByPlaceholderText(/Siento demasiada carga/i),
      { target: { value: 'Bajar carga' } },
    )
    fireEvent.click(screen.getByRole('button', { name: /Enviar solicitud/i }))

    await waitFor(() => {
      expect(onRequestAdjustment).toHaveBeenCalledWith({
        routineId: 1,
        trainerId: 7,
        reason: 'Bajar carga',
      })
    })

    fireEvent.click(screen.getByRole('button', { name: 'Resistencia básica' }))
    expect(onLoadTrainersForRoutine).toHaveBeenCalledWith(2)
  })

  it('bloquea nueva solicitud si ya existe una abierta y permite cancelarla', async () => {
    const openRequest: RoutineAdjustmentRequest = {
      id: 5,
      clientId: 9,
      clientName: 'Light',
      trainerId: 7,
      trainerName: 'Anthony Stark',
      routineId: 1,
      routineName: 'Fuerza cuerpo completo',
      reason: 'Molestia en hombro',
      result: null,
      state: 'Pendiente',
      date: '2026-12-11',
      resolvedAt: null,
    }
    const onCancelAdjustment = vi.fn().mockResolvedValue({
      ...openRequest,
      state: 'Cancelada',
    })

    render(
      <ClientRoutines
        routines={ROUTINES}
        trainersByRoutine={TRAINERS}
        adjustmentRequests={[openRequest]}
        isSubmittingAdjustment={false}
        onLoadTrainersForRoutine={vi.fn()}
        onRequestAdjustment={vi.fn()}
        onCancelAdjustment={onCancelAdjustment}
        onGoToSessions={vi.fn()}
      />,
    )

    expect(
      screen.getByText(/Ya tienes una solicitud abierta para esta rutina/i),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Enviar solicitud/i }),
    ).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: /Cancelar solicitud/i }))
    fireEvent.click(
      screen.getByRole('button', { name: /Sí, cancelar solicitud/i }),
    )

    await waitFor(() => {
      expect(onCancelAdjustment).toHaveBeenCalledWith(5)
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

  it('carga rutinas del programa inscrito y solicita su asignación', async () => {
    const onLoadAvailableRoutines = vi.fn().mockResolvedValue(undefined)
    const onRequestRoutineAssignment = vi.fn().mockResolvedValue(undefined)

    render(
      <ClientRoutines
        routines={ROUTINES}
        enrolledPrograms={ENROLLED_PROGRAMS}
        availableRoutines={AVAILABLE_ROUTINES}
        routineAssignmentRequests={[]}
        trainersByRoutine={TRAINERS}
        adjustmentRequests={[]}
        isSubmittingAdjustment={false}
        onLoadTrainersForRoutine={vi.fn().mockResolvedValue([])}
        onLoadAvailableRoutines={onLoadAvailableRoutines}
        onRequestAdjustment={vi.fn()}
        onCancelAdjustment={vi.fn()}
        onRequestRoutineAssignment={onRequestRoutineAssignment}
        onCancelRoutineAssignment={vi.fn()}
        onGoToSessions={vi.fn()}
      />,
    )

    expect(screen.getByText('Solicitar una rutina aprobada')).toBeInTheDocument()
    await waitFor(() => {
      expect(onLoadAvailableRoutines).toHaveBeenCalledWith(3)
    })

    fireEvent.click(
      screen.getByRole('button', { name: /Solicitar asignación/i }),
    )
    await waitFor(() => {
      expect(onRequestRoutineAssignment).toHaveBeenCalledWith(4)
    })
    expect(
      await screen.findByText('Solicitud de asignación enviada.'),
    ).toBeInTheDocument()
  })

  it('muestra solicitudes pendientes y permite cancelarlas', async () => {
    const onCancelRoutineAssignment = vi.fn().mockResolvedValue(undefined)

    render(
      <ClientRoutines
        routines={ROUTINES}
        enrolledPrograms={ENROLLED_PROGRAMS}
        availableRoutines={AVAILABLE_ROUTINES}
        routineAssignmentRequests={[ASSIGNMENT_REQUEST]}
        trainersByRoutine={TRAINERS}
        adjustmentRequests={[]}
        isSubmittingAdjustment={false}
        onLoadTrainersForRoutine={vi.fn().mockResolvedValue([])}
        onLoadAvailableRoutines={vi.fn().mockResolvedValue(undefined)}
        onRequestAdjustment={vi.fn()}
        onCancelAdjustment={vi.fn()}
        onRequestRoutineAssignment={vi.fn().mockResolvedValue(undefined)}
        onCancelRoutineAssignment={onCancelRoutineAssignment}
        onGoToSessions={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('button', { name: /Solicitud pendiente/i }),
    ).toBeDisabled()
    expect(screen.getByText(/ASIGNAR/)).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', { name: /Cancelar asignación/i }),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Sí, cancelar solicitud' }),
    )
    await waitFor(() => {
      expect(onCancelRoutineAssignment).toHaveBeenCalledWith(5)
    })
  })
})