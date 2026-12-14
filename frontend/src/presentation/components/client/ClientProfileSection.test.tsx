import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ClientProfile } from '../../../domain/entities/ClientProfile'
import type { Location } from '../../../domain/entities/Location'
import ClientProfileSection from './ClientProfileSection'

afterEach(() => {
  cleanup()
})

const LOCATIONS: Location[] = [
  { idLocation: 1, name: 'Sede Centro' },
  { idLocation: 2, name: 'Sede Este' },
]

const PROFILE: ClientProfile = {
  idUser: 9,
  name: 'Light Yagami',
  email: 'light.client@gym.test',
  phone: '55501019',
  age: 23,
  gender: 'MASCULINO',
  location: LOCATIONS[0],
  active: true,
  registerDate: '2026-10-01',
  enrolledPrograms: [
    {
      programId: 1,
      programName: 'Hipertrofia inicial',
      programObjective: 'Aumentar fuerza base',
      programActive: true,
      state: 'Activo',
      registrationDate: '2026-10-01',
    },
  ],
}

describe('ClientProfileSection', () => {
  it('permite editar nombre, correo, edad, género, sede y contraseña opcional', async () => {
    const onUpdateProfile = vi.fn().mockResolvedValue({
      ...PROFILE,
      name: 'Light Actualizado',
      email: 'nuevo@gym.test',
      age: 24,
      gender: 'OTRO',
      location: LOCATIONS[1],
    })
    const onClearFeedback = vi.fn()

    render(
      <ClientProfileSection
        profile={PROFILE}
        locations={LOCATIONS}
        isUpdating={false}
        isDeactivating={false}
        profileError={null}
        profileSuccess={null}
        onUpdateProfile={onUpdateProfile}
        onDeactivateAccount={vi.fn()}
        onClearFeedback={onClearFeedback}
      />,
    )

    expect(screen.getByText('Light Yagami')).toBeInTheDocument()
    expect(screen.getByText('Hipertrofia inicial')).toBeInTheDocument()
    expect(screen.getByText('Sede Centro')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Editar datos/i }))
    expect(onClearFeedback).toHaveBeenCalledTimes(1)

    fireEvent.change(screen.getByLabelText(/Nombre completo/i), {
      target: { value: 'Light Actualizado' },
    })
    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), {
      target: { value: 'nuevo@gym.test' },
    })
    fireEvent.change(screen.getByRole('spinbutton'), {
      target: { value: '24' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Género' }))
    fireEvent.click(screen.getByRole('option', { name: 'Otro' }))

    fireEvent.click(screen.getByRole('button', { name: 'Sede del gimnasio' }))
    fireEvent.click(screen.getByRole('option', { name: 'Sede Este' }))

    fireEvent.change(screen.getByLabelText(/Nueva contraseña/i), {
      target: { value: 'ClaveSegura2026!' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }))

    await waitFor(() => {
      expect(onUpdateProfile).toHaveBeenCalledWith({
        name: 'Light Actualizado',
        email: 'nuevo@gym.test',
        phone: '55501019',
        age: 24,
        gender: 'OTRO',
        idLocation: 2,
        password: 'ClaveSegura2026!',
      })
    })
  })

  it('solicita confirmación antes de desactivar lógicamente la cuenta', async () => {
    const onDeactivateAccount = vi.fn().mockResolvedValue(undefined)

    render(
      <ClientProfileSection
        profile={PROFILE}
        locations={LOCATIONS}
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