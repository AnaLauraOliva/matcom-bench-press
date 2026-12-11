import { describe, expect, it } from 'vitest'

import {
  approvedRoutinesForProgram,
  formatDuration,
  routineMatchesSearch,
  totalAssignedClients,
  type RoutineSummary,
} from './Routine'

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

  it('formatea la duración en minutos y segundos omitiendo los ceros', () => {
    expect(formatDuration(90)).toBe('1 min 30 s')
    expect(formatDuration(60)).toBe('1 min')
    expect(formatDuration(30)).toBe('30 s')
    expect(formatDuration(0)).toBeNull()
    expect(formatDuration(null)).toBeNull()
  })
})
