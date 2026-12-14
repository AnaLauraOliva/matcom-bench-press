import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import ClientsSection from './ClientsSection'

const props = {
  assignments: [],
  enrollments: [],
  programs: [],
  routines: [],
  requests: [],
  onAssign: async () => {},
  onReject: async () => {},
}

afterEach(cleanup)

describe('ClientsSection', () => {
  it('muestra la lista de inscritos por defecto', () => {
    render(<ClientsSection {...props} />)

    expect(screen.getByRole('tab', { name: 'Inscritos' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tabpanel', { name: 'Inscritos' })).toBeVisible()
    expect(document.getElementById('clients-panel-requests')).not.toBeVisible()
  })

  it('cambia de lista al pulsar una pestaña', () => {
    render(<ClientsSection {...props} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Solicitudes de rutina' }))

    expect(screen.getByRole('tab', { name: 'Solicitudes de rutina' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tabpanel', { name: 'Solicitudes de rutina' })).toBeVisible()
  })

  it('cambia de pestaña con las flechas y mueve el foco', () => {
    render(<ClientsSection {...props} />)

    const enrolledTab = screen.getByRole('tab', { name: 'Inscritos' })
    enrolledTab.focus()
    fireEvent.keyDown(enrolledTab, { key: 'ArrowRight' })

    const pendingTab = screen.getByRole('tab', { name: 'Inscripciones sin rutina' })
    expect(pendingTab).toHaveAttribute('aria-selected', 'true')
    expect(pendingTab).toHaveFocus()
  })
})
