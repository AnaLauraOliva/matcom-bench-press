import { useState, type ReactNode } from 'react'
import { Menu } from 'lucide-react'

import AppSidebar, { type AppSidebarGroup } from '../layout/AppSidebar'
import PageLayout from '../layout/PageLayout'
import { CLIENT_NAVIGATION, type ClientSection } from './clientNavigation'

type ClientLayoutProps = {
  section: ClientSection
  onSelectSection: (section: ClientSection) => void
  userName: string
  locationName?: string
  activeRoutineName?: string
  pendingAdjustmentsCount: number
  pageTitle: string
  pageSubtitle: string
  onLogout: () => void
  children: ReactNode
}

/**
 * Shell compartido del panel del cliente.
 * Reutiliza `PageLayout` y `AppSidebar`, ocultando navegación al imprimir PDF.
 */
function ClientLayout({
  section,
  onSelectSection,
  userName,
  locationName,
  activeRoutineName,
  pendingAdjustmentsCount,
  pageTitle,
  pageSubtitle,
  onLogout,
  children,
}: ClientLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleSelect = (nextId: string) => {
    onSelectSection(nextId as ClientSection)
    setMobileMenuOpen(false)
  }

  const sidebarGroups: AppSidebarGroup[] = [
    {
      title: 'Espacio personal',
      items: CLIENT_NAVIGATION.map((item) => ({
        id: item.id,
        label: item.label,
        icon: item.icon,
        badge: item.id === 'routines' ? pendingAdjustmentsCount : undefined,
      })),
    },
  ]

  return (
    <PageLayout
      header={
        <div className="flex w-full items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Abrir menú"
              className="rounded-lg p-2 text-[#52716d] hover:bg-[#f1f7f6]"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={21} />
            </button>
            <div>
              <p className="text-xs font-medium text-[#8aa09d]">
                Panel del cliente
              </p>
              <p className="text-sm font-bold text-[#315652] sm:text-base">
                {pageTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {activeRoutineName && (
              <button
                type="button"
                onClick={() => onSelectSection('routines')}
                className="hidden items-center gap-2 rounded-full bg-[#edf7f5] px-3 py-1.5 text-xs font-semibold text-[#08796f] transition hover:bg-[#ddf0ec] sm:inline-flex"
              >
                <span className="size-2 rounded-full bg-[#00a699]" />
                Rutina activa: {activeRoutineName}
              </button>
            )}
            <div className="grid size-9 place-items-center rounded-full bg-[#004c4c] text-sm font-bold text-white">
              {userName.slice(0, 1).toUpperCase() || 'C'}
            </div>
          </div>
        </div>
      }
      footer={
        <footer className="mx-auto mt-12 flex max-w-360 flex-wrap items-center justify-between gap-3 border-t border-[#e4ecea] px-5 pb-6 pt-5 text-xs text-[#91a29f] sm:px-8 lg:px-10 print:hidden">
          <span>
            © 2026 MatCom Bench Press · Plataforma de gestión de entrenamiento
          </span>
          <span>{locationName ?? 'Portal del cliente'}</span>
        </footer>
      }
    >
      <div className="flex min-h-screen">
        <div className="print:hidden">
          <AppSidebar
            isOpen={mobileMenuOpen}
            onClose={() => setMobileMenuOpen(false)}
            groups={sidebarGroups}
            activeId={section}
            onSelect={handleSelect}
            userName={userName}
            userRole={locationName ?? 'Cliente'}
            onLogout={onLogout}
          />
        </div>

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-360 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
            <div className="mb-7 print:hidden">
              <p className="mb-2 text-xs font-bold uppercase tracking-[1.6px] text-[#00a699]">
                Entrenamiento personal
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#124744] sm:text-[30px]">
                {section === 'overview'
                  ? `¡Hola, ${userName.split(' ')[0] || 'atleta'}!`
                  : pageTitle}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#718783]">
                {pageSubtitle}
              </p>
            </div>

            {children}
          </div>
        </main>
      </div>
    </PageLayout>
  )
}

export default ClientLayout