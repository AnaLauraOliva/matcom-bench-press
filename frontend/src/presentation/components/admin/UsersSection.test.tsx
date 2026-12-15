import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AdminUser } from '../../../domain/entities/AdminUser'

const { getAll, createUser, deleteUser, deactivateUser, getLocations } =
  vi.hoisted(() => ({
    getAll: vi.fn(),
    createUser: vi.fn(),
    deleteUser: vi.fn(),
    deactivateUser: vi.fn(),
    getLocations: vi.fn(),
  }))

vi.mock('../../../infrastructure/repositories/admin/adminUserRepositoryFactory', () => ({
  createAdminUserRepository: () => ({
    getAll,
    createUser,
    deleteUser,
    deactivateUser,
  }),
}))

vi.mock('../../../infrastructure/repositories/locations/locationRepositoryFactory', () => ({
  createLocationRepository: () => ({
    getAll: getLocations,
  }),
}))

import UsersSection from './UsersSection'

const USERS: AdminUser[] = [
  {
    idUser: 1,
    name: 'Diana Martínez',
    email: 'diana@gym.test',
    phone: '+5355550001',
    role: 'ADMIN',
    active: true,
    registerDate: '2026-01-10',
  },
  {
    idUser: 2,
    name: 'Ana Pérez',
    email: 'ana@gym.test',
    phone: '+5355550002',
    role: 'CLIENT',
    active: true,
    registerDate: '2026-10-02',
    detail: 'Sede Centro',
  },
  {
    idUser: 3,
    name: 'Carlos Pérez',
    email: 'carlos@gym.test',
    phone: '+5355550003',
    role: 'TRAINER',
    active: true,
    registerDate: '2026-09-14',
  },
  {
    idUser: 4,
    name: 'María González',
    email: 'maria@gym.test',
    phone: '+5355550004',
    role: 'HEAD_TRAINER',
    active: false,
    registerDate: '2026-08-20',
  },
]

function rowFor(name: string): HTMLElement {
  const cell = screen.getByText(name)
  const row = cell.closest('tr')
  if (!row) throw new Error(`No se encontró la fila de ${name}`)
  return row
}

describe('UsersSection', () => {
  beforeEach(() => {
    getAll.mockReset().mockResolvedValue(USERS.map((user) => ({ ...user })))
    createUser.mockReset()
    deleteUser.mockReset().mockResolvedValue(undefined)
    deactivateUser.mockReset().mockResolvedValue(undefined)
    getLocations.mockReset().mockResolvedValue([
      { idLocation: 1, name: 'Sede Centro' },
      { idLocation: 2, name: 'Sede Norte' },
    ])
  })

  afterEach(cleanup)

  it('muestra los usuarios con su rol (incluido ADMIN) y bloquea las acciones sobre la propia cuenta', async () => {
    render(<UsersSection currentUserId={1} />)

    expect(await screen.findByText('Carlos Pérez')).toBeInTheDocument()
    expect(within(rowFor('Diana Martínez')).getByText('Administrador')).toBeInTheDocument()
    expect(screen.getByText('Desde 2026-01-10')).toBeInTheDocument()
    expect(screen.getByText('Jefe de sala')).toBeInTheDocument()
    expect(screen.getByText('Sede Centro · Desde 2026-10-02')).toBeInTheDocument()

    const selfRow = rowFor('Diana Martínez')
    expect(within(selfRow).getByRole('button', { name: 'Eliminar' })).toBeDisabled()
    expect(within(selfRow).getByRole('button', { name: 'Desactivar' })).toBeDisabled()

    const otherRow = rowFor('Carlos Pérez')
    expect(within(otherRow).getByRole('button', { name: 'Eliminar' })).toBeEnabled()
  })

  it('filtra usuarios por texto de búsqueda', async () => {
    render(<UsersSection currentUserId={100} />)

    await screen.findByText('Carlos Pérez')
    fireEvent.change(screen.getByLabelText('Buscar usuario'), {
      target: { value: 'maria' },
    })

    expect(screen.getByText('María González')).toBeInTheDocument()
    expect(screen.queryByText('Carlos Pérez')).not.toBeInTheDocument()
  })

  it('filtra usuarios por rol incluyendo administradores', async () => {
    render(<UsersSection currentUserId={100} />)

    await screen.findByText('Carlos Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'Filtrar usuarios por rol' }))
    fireEvent.click(screen.getByRole('option', { name: 'Administradores' }))

    expect(screen.getByText('Diana Martínez')).toBeInTheDocument()
    expect(screen.queryByText('Ana Pérez')).not.toBeInTheDocument()
    expect(screen.queryByText('Carlos Pérez')).not.toBeInTheDocument()
  })

  it('crea un entrenador nuevo desde el modal y lo añade a la tabla', async () => {
    createUser.mockResolvedValue({
      idUser: 20,
      name: 'Baki Hanma',
      email: 'baki@gym.test',
      phone: '55509988',
      role: 'TRAINER',
      active: true,
      registerDate: '2026-12-15',
    })

    render(<UsersSection currentUserId={1} />)
    await screen.findByText('Carlos Pérez')

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo usuario' }))
    const dialog = screen.getByRole('dialog')

    fireEvent.change(within(dialog).getByLabelText(/Nombre completo/i), {
      target: { value: 'Baki Hanma' },
    })
    fireEvent.change(within(dialog).getByLabelText(/Correo electrónico/i), {
      target: { value: 'baki@gym.test' },
    })
    fireEvent.change(within(dialog).getByLabelText(/Teléfono/i), {
      target: { value: '55509988' },
    })
    fireEvent.change(within(dialog).getByLabelText(/^Contraseña$/i), {
      target: { value: 'Password123!' },
    })
    fireEvent.change(within(dialog).getByLabelText(/Especialidad/i), {
      target: { value: 'Fuerza funcional' },
    })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Crear usuario' }))

    await waitFor(() =>
      expect(createUser).toHaveBeenCalledWith({
        name: 'Baki Hanma',
        email: 'baki@gym.test',
        phone: '55509988',
        password: 'Password123!',
        role: 'TRAINER',
        specialty: 'Fuerza funcional',
      }),
    )

    expect(await screen.findByText('Baki Hanma')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Usuario «Baki Hanma» creado correctamente.',
    )
  })

  it('permite crear un cliente cargando las sedes y muestra errores del backend', async () => {
    createUser.mockRejectedValueOnce(
      new Error('Ya existe un usuario registrado con ese email.'),
    )

    render(<UsersSection currentUserId={1} />)
    await screen.findByText('Carlos Pérez')

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo usuario' }))
    const dialog = screen.getByRole('dialog')

    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Rol del nuevo usuario' }),
    )
    fireEvent.click(within(dialog).getByRole('option', { name: 'Cliente' }))

    expect(await within(dialog).findByRole('button', { name: 'Sede del nuevo usuario' })).toBeEnabled()

    fireEvent.change(within(dialog).getByLabelText(/Nombre completo/i), {
      target: { value: 'Elena Castro' },
    })
    fireEvent.change(within(dialog).getByLabelText(/Correo electrónico/i), {
      target: { value: 'elena@gym.test' },
    })
    fireEvent.change(within(dialog).getByLabelText(/Teléfono/i), {
      target: { value: '55507766' },
    })
    fireEvent.change(within(dialog).getByLabelText(/^Contraseña$/i), {
      target: { value: 'Password123!' },
    })

    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Género del nuevo usuario' }),
    )
    fireEvent.click(within(dialog).getByRole('option', { name: 'Femenino' }))

    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Sede del nuevo usuario' }),
    )
    fireEvent.click(within(dialog).getByRole('option', { name: 'Sede Norte' }))

    fireEvent.click(within(dialog).getByRole('button', { name: 'Crear usuario' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Ya existe un usuario registrado con ese email.',
    )
    expect(createUser).toHaveBeenCalledWith({
      name: 'Elena Castro',
      email: 'elena@gym.test',
      phone: '55507766',
      password: 'Password123!',
      role: 'CLIENT',
      age: 25,
      gender: 'FEMENINO',
      idLocation: 2,
    })
  })

  it('elimina una cuenta tras confirmarlo y la quita de la lista', async () => {
    render(<UsersSection currentUserId={100} />)

    await screen.findByText('Carlos Pérez')
    fireEvent.click(
      within(rowFor('Carlos Pérez')).getByRole('button', { name: 'Eliminar' }),
    )

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(/Eliminar la cuenta de Carlos Pérez/)).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(deleteUser).toHaveBeenCalledWith(3))
    await waitFor(() =>
      expect(screen.queryByText('Carlos Pérez')).not.toBeInTheDocument(),
    )
    expect(deactivateUser).not.toHaveBeenCalled()
  })

  it('desactiva una cuenta tras confirmarlo y actualiza su estado', async () => {
    render(<UsersSection currentUserId={100} />)

    await screen.findByText('Carlos Pérez')
    fireEvent.click(
      within(rowFor('Carlos Pérez')).getByRole('button', {
        name: 'Desactivar',
      }),
    )

    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => expect(deactivateUser).toHaveBeenCalledWith(3))
    await waitFor(() => {
      expect(within(rowFor('Carlos Pérez')).getByText('Inactivo')).toBeInTheDocument()
    })
    expect(deleteUser).not.toHaveBeenCalled()
  })

  it('muestra el error del backend si no se puede eliminar la cuenta', async () => {
    deleteUser.mockRejectedValue(
      new Error('Debe existir al menos un administrador activo.'),
    )
    render(<UsersSection currentUserId={100} />)

    await screen.findByText('Carlos Pérez')
    fireEvent.click(
      within(rowFor('Carlos Pérez')).getByRole('button', { name: 'Eliminar' }),
    )
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(
      await screen.findByText('Debe existir al menos un administrador activo.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Carlos Pérez')).toBeInTheDocument()
  })

  it('muestra un error si falla la carga inicial', async () => {
    getAll.mockRejectedValue(new Error('No hay conexión con el backend.'))
    render(<UsersSection currentUserId={100} />)

    expect(
      await screen.findByText('No hay conexión con el backend.'),
    ).toBeInTheDocument()
  })
})