import { afterEach, describe, expect, it, vi } from 'vitest'

import { createAuthRepository } from './authRepositoryFactory'
import { createAdjustmentRequestRepository } from './adjustmentRequestRepositoryFactory'
import { createLocationRepository } from './locationRepositoryFactory'
import { createExerciseRepository } from './exerciseRepositoryFactory'
import { createGenerateRoutinePort } from './generateRoutineFactory'
import { createProgramRepository } from './programRepositoryFactory'
import { createRoutineAssignmentRepository } from './routineAssignmentRepositoryFactory'
import { createRoutineRepository } from './routineRepositoryFactory'
import { createRoutineValidationRepository } from './routineValidationRepositoryFactory'
import { createTrainerClientSummaryRepository } from './trainerClientSummaryRepositoryFactory'

import { HttpAuthRepository } from './HttpAuthRepository'
import { HttpAdjustmentRequestRepository } from './HttpAdjustmentRequestRepository'
import { MockAuthRepository } from './MockAuthRepository'
import { MockAdjustmentRequestRepository } from './MockAdjustmentRequestRepository'
import { HttpLocationRepository } from './HttpLocationRepository'
import { MockLocationRepository } from './MockLocationRepository'
import { HttpExerciseRepository } from './HttpExerciseRepository'
import { MockExerciseRepository } from './MockExerciseRepository'
import { HttpGenerateRoutine } from './HttpGenerateRoutine'
import { MockGenerateRoutine } from './MockGenerateRoutine'
import { HttpProgramRepository } from './HttpProgramRepository'
import { MockProgramRepository } from './MockProgramRepository'
import { HttpRoutineAssignmentRepository } from './HttpRoutineAssignmentRepository'
import { MockRoutineAssignmentRepository } from './MockRoutineAssignmentRepository'
import { HttpRoutineRepository } from './HttpRoutineRepository'
import { MockRoutineRepository } from './MockRoutineRepository'
import { HttpRoutineValidationRepository } from './HttpRoutineValidationRepository'
import { MockRoutineValidationRepository } from './MockRoutineValidationRepository'
import { HttpTrainerClientSummaryRepository } from './HttpTrainerClientSummaryRepository'
import { MockTrainerClientSummaryRepository } from './MockTrainerClientSummaryRepository'

// `stubEnv` modifica `import.meta.env` durante la prueba; se restaura aquí.
afterEach(() => {
  vi.unstubAllEnvs()
})

// Comprueba el interruptor de mocks en todas las factories de repositorio.
describe.each([
  ['auth', createAuthRepository, MockAuthRepository, HttpAuthRepository],
  [
    'locations',
    createLocationRepository,
    MockLocationRepository,
    HttpLocationRepository,
  ],
  [
    'exercises',
    createExerciseRepository,
    MockExerciseRepository,
    HttpExerciseRepository,
  ],
  [
    'generate routine',
    createGenerateRoutinePort,
    MockGenerateRoutine,
    HttpGenerateRoutine,
  ],
  [
    'programs',
    createProgramRepository,
    MockProgramRepository,
    HttpProgramRepository,
  ],
  [
    'routines',
    createRoutineRepository,
    MockRoutineRepository,
    HttpRoutineRepository,
  ],
  [
    'routine assignment',
    createRoutineAssignmentRepository,
    MockRoutineAssignmentRepository,
    HttpRoutineAssignmentRepository,
  ],
  [
    'routine validation',
    createRoutineValidationRepository,
    MockRoutineValidationRepository,
    HttpRoutineValidationRepository,
  ],
  [
    'trainer client summary',
    createTrainerClientSummaryRepository,
    MockTrainerClientSummaryRepository,
    HttpTrainerClientSummaryRepository,
  ],
  [
    'adjustment requests',
    createAdjustmentRequestRepository,
    MockAdjustmentRequestRepository,
    HttpAdjustmentRequestRepository,
  ],
] as const)(
  'factory de %s',
  (_name, create, MockAdapter, HttpAdapter) => {
    it('usa el mock cuando VITE_USE_MOCK es true', () => {
      vi.stubEnv('VITE_USE_MOCK', 'true')

      expect(create()).toBeInstanceOf(MockAdapter)
    })

    it('usa HTTP cuando VITE_USE_MOCK es false o no vale true', () => {
      vi.stubEnv('VITE_USE_MOCK', 'false')
      expect(create()).toBeInstanceOf(HttpAdapter)

      vi.stubEnv('VITE_USE_MOCK', '')
      expect(create()).toBeInstanceOf(HttpAdapter)
    })
  },
)
