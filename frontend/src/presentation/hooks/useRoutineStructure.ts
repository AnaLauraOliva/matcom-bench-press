import { useState } from 'react'

import { GetRoutineStructure } from '../../application/use-cases/routines/GetRoutineStructure'
import { createRoutineRepository } from '../../infrastructure/repositories/routines/routineRepositoryFactory'
import type { RoutineStructure, RoutineSummary } from '../../domain/entities/Routine'

const getRoutineStructure = new GetRoutineStructure(createRoutineRepository())

/** Estructura de la rutina seleccionada y estado de su carga. */
export type SelectedRoutineStructure = {
  routineId: number
  routineName: string
  creatorName: string
  date: string
  structure: RoutineStructure | null
  error: boolean
}

/**
 * Carga la estructura de la rutina seleccionada y descarta respuestas que
 * lleguen después de que el usuario haya elegido otra.
 */
export function useRoutineStructure() {
  const [selected, setSelected] = useState<SelectedRoutineStructure | null>(null)

  const open = async (routine: RoutineSummary) => {
    setSelected({
      routineId: routine.id,
      routineName: routine.name,
      creatorName: routine.creatorName,
      date: routine.date,
      structure: null,
      error: false,
    })

    try {
      const structure = await getRoutineStructure.execute(routine.id)
      setSelected((current) =>
        current?.routineId === routine.id ? { ...current, structure } : current,
      )
    } catch {
      setSelected((current) =>
        current?.routineId === routine.id ? { ...current, error: true } : current,
      )
    }
  }

  const close = () => setSelected(null)

  return { selected, open, close }
}
