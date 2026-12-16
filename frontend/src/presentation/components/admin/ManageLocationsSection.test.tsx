import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { ManagedLocation } from '../../../domain/entities/Location'

const {
  getManagedLocations,
  createLocation,
  updateLocation,
  deleteLocation,
} = vi.hoisted(() => ({
  getManagedLocations: vi.fn(),
  createLocation: vi.fn(),
  updateLocation: vi.fn(),
  deleteLocation: vi.fn(),
}))

vi.mock(
  '../../../infrastructure/repositories/locations/locationRepositoryFactory',
  () => ({
    createLocationRepository: () => ({
      getAll: vi.fn(),
      getManagedLocations,
      createLocation,
      updateLocation,
      deleteLocation,
    }),
  }),
)

import ManageLocationsSection from './ManageLocationsSection'

const LOCATIONS: ManagedLocation[] = [
  {
    idLocation: 1,
    name: 'Sede Centro',
    address: 'Calle 23, esquina a L, Plaza',
    clientsCount: 4,
  },
  {
    idLocation: 2,
    name: 'Sede Norte',
    address: 'Avenida 5ta entre 84 y 86, Miramar',
    clientsCount: 0,
  },
]

describe('ManageLocationsSection', () => {
  beforeEach(() => {
    getManagedLocations.mockReset().mockResolvedValue(LOCATIONS.map((l) => ({ ...l })))
    createLocation.mockReset()
    updateLocation.mockReset()
    deleteLocation.mockReset().mockResolvedValue(undefined)
  })

  afterEach(cleanup)

  it('muestra las sedes y bloquea el botón eliminar si tiene clientes', async () => {
    render(<ManageLocationsSection />)

    expect(await screen.findByText('Sede Centro')).toBeInTheDocument()
    expect(screen.getByText('Calle 23, esquina a L, Plaza')).toBeInTheDocument()
    expect(screen.getByText('4 clientes')).toBeInTheDocument()

    const rows = screen.getAllByRole('row').slice(1)
    const centroDeleteBtn = within(rows[0]).getByRole('button', { name: 'Eliminar' })
    const norteDeleteBtn = within(rows[1]).getByRole('button', { name: 'Eliminar' })

    expect(centroDeleteBtn).toBeDisabled()
    expect(norteDeleteBtn).toBeEnabled()
  })

  it('filtra por término de búsqueda', async () => {
    render(<ManageLocationsSection />)
    await screen.findByText('Sede Centro')

    fireEvent.change(screen.getByLabelText('Buscar sede'), {
      target: { value: 'Miramar' },
    })

    expect(screen.getByText('Sede Norte')).toBeInTheDocument()
    expect(screen.queryByText('Sede Centro')).not.toBeInTheDocument()
  })

  it('crea una nueva sede mediante el modal', async () => {
    createLocation.mockResolvedValue({
      idLocation: 3,
      name: 'Sede Oeste',
      address: 'Calle 10, Vedado',
      clientsCount: 0,
    })

    render(<ManageLocationsSection />)
    await screen.findByText('Sede Centro')

    fireEvent.click(screen.getByRole('button', { name: 'Nueva sede' }))
    const dialog = screen.getByRole('dialog')

    fireEvent.change(within(dialog).getByLabelText(/Nombre de la sede/i), {
      target: { value: 'Sede Oeste' },
    })
    fireEvent.change(within(dialog).getByLabelText(/Dirección física/i), {
      target: { value: 'Calle 10, Vedado' },
    })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Crear sede' }))

    await waitFor(() =>
      expect(createLocation).toHaveBeenCalledWith({
        name: 'Sede Oeste',
        address: 'Calle 10, Vedado',
      }),
    )

    expect(await screen.findByText('Sede Oeste')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sede «Sede Oeste» creada correctamente.',
    )
  })

  it('edita una sede existente', async () => {
    updateLocation.mockResolvedValue({
      idLocation: 2,
      name: 'Sede Norte Renovada',
      address: 'Avenida 5ta entre 84 y 86, Miramar',
      clientsCount: 0,
    })

    render(<ManageLocationsSection />)
    await screen.findByText('Sede Norte')

    const rows = screen.getAllByRole('row').slice(1)
    fireEvent.click(within(rows[1]).getByRole('button', { name: 'Editar' }))
    const dialog = screen.getByRole('dialog')

    fireEvent.change(within(dialog).getByLabelText(/Nombre de la sede/i), {
      target: { value: 'Sede Norte Renovada' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() =>
      expect(updateLocation).toHaveBeenCalledWith(2, {
        name: 'Sede Norte Renovada',
        address: 'Avenida 5ta entre 84 y 86, Miramar',
      }),
    )

    expect(await screen.findByText('Sede Norte Renovada')).toBeInTheDocument()
  })

  it('elimina una sede sin clientes tras confirmación', async () => {
    render(<ManageLocationsSection />)
    await screen.findByText('Sede Norte')

    const rows = screen.getAllByRole('row').slice(1)
    fireEvent.click(within(rows[1]).getByRole('button', { name: 'Eliminar' }))

    const confirmDialog = screen.getByRole('dialog')
    expect(within(confirmDialog).getByText(/¿Deseas eliminar la sede «Sede Norte»?/)).toBeInTheDocument()

    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Eliminar sede' }))

    await waitFor(() => expect(deleteLocation).toHaveBeenCalledWith(2))
    await waitFor(() =>
      expect(screen.queryByText('Sede Norte')).not.toBeInTheDocument(),
    )
  })

  it('muestra el error si falla la eliminación', async () => {
    deleteLocation.mockRejectedValue(
      new Error('La sede tiene clientes aún, resuelve los conflictos.'),
    )

    render(<ManageLocationsSection />)
    await screen.findByText('Sede Norte')

    const rows = screen.getAllByRole('row').slice(1)
    fireEvent.click(within(rows[1]).getByRole('button', { name: 'Eliminar' }))

    const confirmDialog = screen.getByRole('dialog')
    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Eliminar sede' }))

    expect(
      await within(confirmDialog).findByRole('alert'),
    ).toHaveTextContent('La sede tiene clientes aún')
  })
})