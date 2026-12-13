import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { RoutineSummary } from '../../../domain/entities/Routine'

const ROUTINE: RoutineSummary = {
  id: 4,
  name: 'Fuerza · Tren inferior',
  date: '2026-12-09T00:00:00.000Z',
  idCreator: 3,
  creatorName: 'Carlos Pérez',
  programNames: ['Hipertrofia inicial'],
  assignedClientsCount: 0,
  validationStatus: 'Pendiente',
}

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
})

describe('ReviewSection', () => {
  it('exige observaciones para rechazar y confirma la devolución al entrenador', async () => {
    // El hook de estructura crea su repositorio al importarse: el mock debe
    // estar activo antes del import dinámico.
    vi.stubEnv('VITE_USE_MOCK', 'true')
    const { default: ReviewSection } = await import('./ReviewSection')
    const onDecide = vi.fn().mockResolvedValue(undefined)

    render(<ReviewSection routines={[ROUTINE]} creatorId={6} onDecide={onDecide} />)

    fireEvent.click(
      screen.getByRole('button', { name: 'Validar Fuerza · Tren inferior' }),
    )

    const rejectButton = await screen.findByRole('button', { name: 'Rechazar' })
    expect(rejectButton).toBeDisabled()

    fireEvent.change(
      screen.getByLabelText('Observaciones para el entrenador'),
      { target: { value: 'Añadir movilidad de cadera.' } },
    )
    fireEvent.click(rejectButton)

    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Rechazar' }),
    )

    expect(
      await screen.findByText(
        'La rutina «Fuerza · Tren inferior» fue rechazada y devuelta al entrenador.',
      ),
    ).toBeInTheDocument()
    expect(onDecide).toHaveBeenCalledWith({
      routineId: 4,
      decision: 'reject',
      observations: 'Añadir movilidad de cadera.',
    })
  })
})
