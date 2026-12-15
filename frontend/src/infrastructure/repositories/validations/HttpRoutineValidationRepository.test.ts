import { beforeEach, describe, expect, it, vi } from 'vitest'

const { post } = vi.hoisted(() => ({ post: vi.fn() }))

vi.mock('../../http/apiClient', () => ({ default: { post } }))

import { HttpRoutineValidationRepository } from './HttpRoutineValidationRepository'

beforeEach(() => {
  post.mockReset()
  post.mockResolvedValue({ data: {} })
})

describe('HttpRoutineValidationRepository', () => {
  it('acepta la rutina en el endpoint de aceptación', async () => {
    await new HttpRoutineValidationRepository().decide({ routineId: 7, decision: 'approve' })

    expect(post).toHaveBeenCalledWith('/validation/routines/7/accept')
  })

  it('rechaza la rutina con las observaciones indicadas', async () => {
    await new HttpRoutineValidationRepository().decide({
      routineId: 7,
      decision: 'reject',
      observations: '  Ajustar el descanso.  ',
    })

    expect(post).toHaveBeenCalledWith('/validation/routines/7/reject', {
      observations: 'Ajustar el descanso.',
    })
  })
})
