import { afterEach, describe, expect, it, vi } from 'vitest'

import { createAuthRepository } from '../auth/authRepositoryFactory'
import { createAdjustmentRequestRepository } from '../adjustments/adjustmentRequestRepositoryFactory'
import { createLocationRepository } from '../locations/locationRepositoryFactory'
import { createExerciseRepository } from '../exercises/exerciseRepositoryFactory'
import { createGenerateRoutinePort } from '../routines/generateRoutineFactory'
import { createProgramRepository } from '../programs/programRepositoryFactory'
import { createRoutineAssignmentRepository } from '../assignments/routineAssignmentRepositoryFactory'
import { createRoutineRepository } from '../routines/routineRepositoryFactory'
import { createRoutineValidationRepository } from '../validations/routineValidationRepositoryFactory'
import { createGeneratedRoutinesReportRepository } from '../reports/generatedRoutinesReportRepositoryFactory'
import { createRoutineComparisonRepository } from '../reports/routineComparisonRepositoryFactory'
import { createValidatedRoutinesReportRepository } from '../reports/validatedRoutinesReportRepositoryFactory'

import { HttpAuthRepository } from '../auth/HttpAuthRepository'
import { HttpAdjustmentRequestRepository } from '../adjustments/HttpAdjustmentRequestRepository'
import { MockAuthRepository } from '../auth/MockAuthRepository'
import { MockAdjustmentRequestRepository } from '../adjustments/MockAdjustmentRequestRepository'
import { HttpLocationRepository } from '../locations/HttpLocationRepository'
import { MockLocationRepository } from '../locations/MockLocationRepository'
import { HttpExerciseRepository } from '../exercises/HttpExerciseRepository'
import { MockExerciseRepository } from '../exercises/MockExerciseRepository'
import { HttpGenerateRoutine } from '../routines/HttpGenerateRoutine'
import { MockGenerateRoutine } from '../routines/MockGenerateRoutine'
import { HttpProgramRepository } from '../programs/HttpProgramRepository'
import { MockProgramRepository } from '../programs/MockProgramRepository'
import { HttpRoutineAssignmentRepository } from '../assignments/HttpRoutineAssignmentRepository'
import { MockRoutineAssignmentRepository } from '../assignments/MockRoutineAssignmentRepository'
import { HttpRoutineRepository } from '../routines/HttpRoutineRepository'
import { MockRoutineRepository } from '../routines/MockRoutineRepository'
import { HttpRoutineValidationRepository } from '../validations/HttpRoutineValidationRepository'
import { MockRoutineValidationRepository } from '../validations/MockRoutineValidationRepository'
import { HttpGeneratedRoutinesReportRepository } from '../reports/HttpGeneratedRoutinesReportRepository'
import { MockGeneratedRoutinesReportRepository } from '../reports/MockGeneratedRoutinesReportRepository'
import { HttpRoutineComparisonRepository } from '../reports/HttpRoutineComparisonRepository'
import { MockRoutineComparisonRepository } from '../reports/MockRoutineComparisonRepository'
import { HttpValidatedRoutinesReportRepository } from '../reports/HttpValidatedRoutinesReportRepository'
import { MockValidatedRoutinesReportRepository } from '../reports/MockValidatedRoutinesReportRepository'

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
    'adjustment requests',
    createAdjustmentRequestRepository,
    MockAdjustmentRequestRepository,
    HttpAdjustmentRequestRepository,
  ],
  [
    'generated routines report',
    createGeneratedRoutinesReportRepository,
    MockGeneratedRoutinesReportRepository,
    HttpGeneratedRoutinesReportRepository,
  ],
  [
    'routine comparison',
    createRoutineComparisonRepository,
    MockRoutineComparisonRepository,
    HttpRoutineComparisonRepository,
  ],
  [
    'validated routines report',
    createValidatedRoutinesReportRepository,
    MockValidatedRoutinesReportRepository,
    HttpValidatedRoutinesReportRepository,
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
