import { ClipboardCheck } from 'lucide-react'

import type { AuthSession } from '../../../../application/dtos/auth'
import AppSidebar, { type AppSidebarGroup } from '../../layout/AppSidebar'

import { TRAINER_NAVIGATION, type TrainerSection } from './trainerNavigation'

type TrainerSidebarProps = {
  section: TrainerSection
  isMenuOpen: boolean
  onSelectSection: (section: TrainerSection) => void
  onCloseMenu: () => void
  isHeadTrainer: boolean
  pendingReviews: number
  pendingCorrections: number
  session: AuthSession | null
  logout: () => void
}

/**
 * Barra lateral del entrenador: navegación de trabajo y, para el jefe de sala,
 * acceso a la validación de rutinas pendientes.
 */
function TrainerSidebar({
  section,
  isMenuOpen,
  onSelectSection,
  onCloseMenu,
  isHeadTrainer,
  pendingReviews,
  pendingCorrections,
  session,
  logout,
}: TrainerSidebarProps) {
  const groups: AppSidebarGroup[] = [
    {
      title: 'Espacio de trabajo',
      items: TRAINER_NAVIGATION.map((item) => ({
        id: item.id,
        label: item.label,
        icon: item.icon,
        badge: item.id === 'corrections' ? pendingCorrections : undefined,
      })),
    },
  ]

  if (isHeadTrainer) {
    groups.push({
      title: 'Supervisión',
      items: [
        {
          id: 'review',
          label: 'Validar rutinas',
          icon: ClipboardCheck,
          badge: pendingReviews,
        },
      ],
    })
  }

  return (
    <AppSidebar
      isOpen={isMenuOpen}
      onClose={onCloseMenu}
      groups={groups}
      activeId={section}
      onSelect={(id) => onSelectSection(id as TrainerSection)}
      userName={session?.user.name ?? 'Entrenador'}
      userRole={isHeadTrainer ? 'Jefe de sala' : 'Entrenador'}
      onLogout={logout}
    />
  )
}

export default TrainerSidebar
