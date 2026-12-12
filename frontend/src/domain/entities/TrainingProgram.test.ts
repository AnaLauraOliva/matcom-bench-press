import { describe, expect, it } from 'vitest'

import {
  attendsProgram,
  totalAttendedEnrollments,
  type TrainingProgramSummary,
} from './TrainingProgram'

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

describe('programas de entrenamiento', () => {
  it('atiende si puede generar o validar rutinas', () => {
    expect(attendsProgram(program({ canGenerate: true }))).toBe(true)
    expect(attendsProgram(program({ canValidate: true }))).toBe(true)
    expect(attendsProgram(program())).toBe(false)
  })

  it('suma las inscripciones de los programas que atiende', () => {
    const programs = [
      program({ id: 1, enrolledClientsCount: 12, canGenerate: true }),
      program({ id: 2, enrolledClientsCount: 7, canValidate: true }),
      program({ id: 3, enrolledClientsCount: 5 }),
    ]

    expect(totalAttendedEnrollments(programs)).toBe(19)
  })
})
