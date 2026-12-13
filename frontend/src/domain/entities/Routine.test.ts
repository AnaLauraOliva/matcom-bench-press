import { describe, expect, it } from 'vitest'

import {
  approvedRoutinesForProgram,
  formatDuration,
  pendingRoutinesToValidate,
  rejectedRoutinesToCorrect,
  routineMatchesSearch,
  totalAssignedClients,
  type RoutineSummary,
} from './Routine'
import type { TrainingProgramSummary } from './TrainingProgram'

function routine(overrides: Partial<RoutineSummary> = {}): RoutineSummary {
  return {
    id: 1,
    name: 'Rutina',
    date: '2026-12-09T00:00:00.000Z',
    idCreator: 6,
    creatorName: 'Entrenador',
    programNames: [],
    assignedClientsCount: 0,
    validationStatus: 'Pendiente',
    ...overrides,
  }
}

function program(overrides: Partial<TrainingProgramSummary> = {}): TrainingProgramSummary {
  return {
    id: 1,
    name: 'Programa',
    active: true,
    objective: '',
    description: '',
    enrolledClientsCount: 0,
    routineCount: 0,
    canGenerate: false,
    canValidate: false,
    ...overrides,
  }
}

describe('rutinas', () => {
  it('busca por nombre de rutina, creador o programa sin distinguir mayúsculas', () => {
    const sample = routine({
      name: 'Fuerza cuerpo completo',
      creatorName: 'Satoru Gojo',
      programNames: ['Hipertrofia inicial', 'Resistencia general'],
    })

    expect(routineMatchesSearch(sample, 'fuerza')).toBe(true)
    expect(routineMatchesSearch(sample, 'GOJO')).toBe(true)
    expect(routineMatchesSearch(sample, 'hipertrofia')).toBe(true)
    expect(routineMatchesSearch(sample, 'movilidad')).toBe(false)
    expect(routineMatchesSearch(sample, '   ')).toBe(true)
  })

  it('suma los clientes solo de las rutinas del creador indicado', () => {
    const routines = [
      routine({ id: 1, idCreator: 6, assignedClientsCount: 2 }),
      routine({ id: 2, idCreator: 6, assignedClientsCount: 1 }),
      routine({ id: 3, idCreator: 7, assignedClientsCount: 5 }),
    ]

    expect(totalAssignedClients(routines, 6)).toBe(3)
    expect(totalAssignedClients(routines, 9)).toBe(0)
  })

  it('devuelve solo las rutinas aprobadas del programa indicado', () => {
    const routines = [
      routine({ id: 1, programNames: ['Hipertrofia inicial'], validationStatus: 'Aprobada' }),
      routine({ id: 2, programNames: ['Hipertrofia inicial'], validationStatus: 'Pendiente' }),
      routine({ id: 3, programNames: ['Resistencia general'], validationStatus: 'Aprobada' }),
    ]

    expect(approvedRoutinesForProgram(routines, 'Hipertrofia inicial')).toEqual([routines[0]])
  })

  it('deja pendientes solo las rutinas de programas que puede validar por completo', () => {    const programs: TrainingProgramSummary[] = [
      program({ id: 1, name: 'Hipertrofia inicial', canValidate: true }),
      program({ id: 2, name: 'Resistencia general', canValidate: false }),
    ]
    const routines = [
      routine({ id: 1, programNames: ['Hipertrofia inicial'] }),
      routine({ id: 2, programNames: ['Resistencia general'] }),
      routine({ id: 3, programNames: ['Hipertrofia inicial'], validationStatus: 'Aprobada' }),
      routine({ id: 4, programNames: ['Hipertrofia inicial', 'Resistencia general'] }),
      routine({ id: 5, programNames: [] }),
    ]

    expect(pendingRoutinesToValidate(routines, programs).map((item) => item.id)).toEqual([1])
  })

  it('devuelve solo las rutinas rechazadas del creador indicado', () => {
    const routines = [
      routine({ id: 1, idCreator: 6, validationStatus: 'Rechazada' }),
      routine({ id: 2, idCreator: 6, validationStatus: 'Aprobada' }),
      routine({ id: 3, idCreator: 7, validationStatus: 'Rechazada' }),
    ]

    expect(rejectedRoutinesToCorrect(routines, 6).map((item) => item.id)).toEqual([1])
    expect(rejectedRoutinesToCorrect(routines, 9)).toEqual([])
  })

  it('formatea la duración en minutos y segundos omitiendo los ceros', () => {
    expect(formatDuration(90)).toBe('1 min 30 s')
    expect(formatDuration(60)).toBe('1 min')
    expect(formatDuration(30)).toBe('30 s')
    expect(formatDuration(0)).toBeNull()
    expect(formatDuration(null)).toBeNull()
  })
})
