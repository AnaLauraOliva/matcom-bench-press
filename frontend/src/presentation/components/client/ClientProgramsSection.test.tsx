import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type {
  ClientProgram,
  GymProgram,
} from '../../../domain/entities/ClientProfile'
import ClientProgramsSection from './ClientProgramsSection'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const GYM_PROGRAMS: GymProgram[] = [
  {
    programId: 1,
    name: 'Hipertrofia inicial',
    objective: 'Aumentar fuerza base',
    description: 'Programa de fuerza progresiva para principiantes.',
    active: true,
    routineCount: 2,
    enrolledClientsCount: 10,
  },
  {
    programId: 3,
    name: 'Movilidad y Bienestar',
    objective: 'Mejorar flexibilidad y postura',
    description: 'Sesiones suaves de estiramiento y movilidad articular.',
    active: true,
    routineCount: 1,
    enrolledClientsCount: 5,
  },
]

const ENROLLED: ClientProgram[] = [
  {
    programId: 1,
    programName: 'Hipertrofia inicial',
    programObjective: 'Aumentar fuerza base',
    programActive: true,
    state: 'Activo',
    registrationDate: '2026-10-01',
  },
]

describe('ClientProgramsSection', () => {
  it('filtra entre todos, mis inscritos y no inscritos, y busca por texto', () => {
    render(
      <ClientProgramsSection
        gymPrograms={GYM_PROGRAMS}
        enrolledPrograms={ENROLLED}
      />,
    )

    expect(screen.getByText('2 programas encontrados')).toBeInTheDocument()

    // Solo inscritos.
    fireEvent.click(screen.getByRole('button', { name: 'Mis inscritos' }))
    expect(screen.getByText('Hipertrofia inicial')).toBeInTheDocument()
    expect(
      screen.queryByText('Movilidad y Bienestar'),
    ).not.toBeInTheDocument()

    // Solo no inscritos.
    fireEvent.click(screen.getByRole('button', { name: 'No inscritos' }))
    expect(screen.getByText('Movilidad y Bienestar')).toBeInTheDocument()
    expect(screen.queryByText('Hipertrofia inicial')).not.toBeInTheDocument()

    // Todos + búsqueda.
    fireEvent.click(screen.getByRole('button', { name: 'Todos' }))
    fireEvent.change(
      screen.getByLabelText('Buscar programas de entrenamiento'),
      { target: { value: 'flexibilidad' } },
    )
    expect(screen.getByText('Movilidad y Bienestar')).toBeInTheDocument()
    expect(screen.queryByText('Hipertrofia inicial')).not.toBeInTheDocument()
  })

  it('ordena columnas, abre la descripción y exporta a PDF', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {})

    render(
      <ClientProgramsSection
        gymPrograms={GYM_PROGRAMS}
        enrolledPrograms={ENROLLED}
      />,
    )

    // Ordenar por cantidad de rutinas ascendente (1 antes que 2).
    fireEvent.click(screen.getByRole('button', { name: /Rutinas/i }))
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows[0]).toHaveTextContent('Movilidad y Bienestar')
    expect(rows[1]).toHaveTextContent('Hipertrofia inicial')

    // Leer descripción.
    fireEvent.click(
      screen.getAllByRole('button', { name: /Leer descripción/i })[0],
    )
    expect(
      screen.getByText('Sesiones suaves de estiramiento y movilidad articular.'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))

    // Exportar a PDF.
    fireEvent.click(screen.getByRole('button', { name: /Exportar a PDF/i }))
    expect(printSpy).toHaveBeenCalledTimes(1)
  })
})