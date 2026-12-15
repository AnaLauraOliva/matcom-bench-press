import type { GenerateRoutinePort } from '../../../application/ports/GenerateRoutinePort'
import { HttpGenerateRoutine } from './HttpGenerateRoutine'
import { MockGenerateRoutine } from './MockGenerateRoutine'

/**
 * Selecciona el adaptador de generación según `VITE_USE_MOCK`.
 *
 * Solo el valor exacto `true` activa los mocks; cualquier otro usa el backend.
 */
export function createGenerateRoutinePort(): GenerateRoutinePort {
  return import.meta.env.VITE_USE_MOCK === 'true'
    ? new MockGenerateRoutine()
    : new HttpGenerateRoutine()
}
