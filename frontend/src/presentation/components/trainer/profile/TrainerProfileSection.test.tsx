import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { TrainerProfile } from '../../../../domain/entities/TrainerProfile'
import type { TrainingProgramSummary } from '../../../../domain/entities/TrainingProgram'
import TrainerProfileSection from './TrainerProfileSection'

afterEach(() => {
  cleanup()
})

const PROFILE: TrainerProfile = {
  idUser: 6,
  name: 'Satoru Gojo',
  email: 'gojo@demo.com',
  phone: '600000000',
  specialty: 'Fuerza e hipertrofia',
  active: true,
  registerDate: '2026-01-01',
}

const PROGRAMS: TrainingProgramSummary[] = [
  {
    id: 1,
    name: 'Hipertrofia inicial',
    active: true,
    objective: 'Aumentar fuerza y masa muscular',
    description: 'Programa de fuerza',
    enrolledClientsCount: 3,
    routineCount: 2,
    canGenerate: true,
    canValidate: false,
  },
]

describe('TrainerProfileSection', () => {
  it('muestra la especialidad como dato de solo lectura y los programas atendidos', async () => {
    const onUpdateProfile = vi.fn().mockResolvedValue(PROFILE)

    render(
      <TrainerProfileSection
        profile={PROFILE}
        programs={PROGRAMS}
        isUpdating={false}
        isDeactivating={false}
        profileError={null}
        profileSuccess={null}
        onUpdateProfile={onUpdateProfile}
        onDeactivateAccount={vi.fn()}
        onClearFeedback={vi.fn()}
      />,
    )

    expect(screen.getByText('Satoru Gojo')).toBeInTheDocument()
    expect(screen.getByText('Fuerza e hipertrofia')).toBeInTheDocument()
    expect(screen.getByText('Hipertrofia inicial')).toBeInTheDocument()
    expect(screen.getByText('Programas que atiende')).toBeInTheDocument()
    expect(screen.queryByText(/Edad y género/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Sede asignada/i)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Editar datos/i }))

    const specialty = screen.getByLabelText(/Especialidad/i)
    expect(specialty).toHaveAttribute('readonly')

    fireEvent.change(screen.getByLabelText(/Nombre completo/i), {
      target: { value: 'Satoru Actualizado' },
    })
    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
      target: { value: 'nuevo@gym.test' },
    })
    fireEvent.change(screen.getByLabelText(/Nueva contraseña/i), {
      target: { value: 'ClaveSegura2026!' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }))

    await waitFor(() => {
      expect(onUpdateProfile).toHaveBeenCalledWith({
        name: 'Satoru Actualizado',
        email: 'nuevo@gym.test',
        phone: '600000000',
        password: 'ClaveSegura2026!',
      })
    })
  })

  it('solicita confirmación antes de desactivar lógicamente la cuenta', async () => {
    const onDeactivateAccount = vi.fn().mockResolvedValue(undefined)

    render(
      <TrainerProfileSection
        profile={PROFILE}
        programs={PROGRAMS}
        isUpdating={false}
        isDeactivating={false}
        profileError={null}
        profileSuccess={null}
        onUpdateProfile={vi.fn()}
        onDeactivateAccount={onDeactivateAccount}
        onClearFeedback={vi.fn()}
      />,
    )

    fireEvent.click(
      screen.getByRole('button', { name: /Desactivar mi cuenta/i }),
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Sí, desactivar/i }))

    await waitFor(() => {
      expect(onDeactivateAccount).toHaveBeenCalledTimes(1)
    })
  })
})
