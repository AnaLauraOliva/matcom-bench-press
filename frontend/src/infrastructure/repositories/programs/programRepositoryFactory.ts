import type { ProgramRepository } from '../../../application/ports/ProgramRepository'
import { HttpProgramRepository } from './HttpProgramRepository'
import { MockProgramRepository } from './MockProgramRepository'

/**
 * Selecciona el adaptador de programas según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createProgramRepository(): ProgramRepository {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockProgramRepository()
    : new HttpProgramRepository()
}
