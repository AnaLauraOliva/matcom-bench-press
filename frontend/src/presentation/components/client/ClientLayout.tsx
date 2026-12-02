import { useState, type ReactNode } from 'react'
import { Dumbbell, LogOut, Menu, Sparkles, X } from 'lucide-react'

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
 * Estructura visual compartida del panel del cliente.
 * Reutiliza `PageLayout` e incluye navegación responsiva y estilos preparados para impresión PDF.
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

  const handleSelect = (nextSection: ClientSection) => {
    onSelectSection(nextSection)
    setMobileMenuOpen(false)
  }

  return (
    <PageLayout
      header={
        <div className="flex w-full items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Abrir menú"
              className="rounded-lg p-2 text-[#52716d] hover:bg-[#f1f7f6] lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={21} />
            </button>
            <div>
              <p className="text-xs font-medium text-[#8aa09d]">Panel del cliente</p>
              <p className="text-sm font-bold text-[#315652] sm:text-base">{pageTitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {activeRoutineName && (
              <button
                type="button"
                onClick={() => handleSelect('routines')}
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
        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#e4ecea] px-6 py-5 text-xs text-[#91a29f] print:hidden">
          <span>© 2026 MatCom Bench Press · Plataforma de gestión de entrenamiento</span>
          <span>{locationName ?? 'Portal del cliente'}</span>
        </footer>
      }
    >
      <div className="flex min-h-screen">
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/30 lg:hidden print:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-67.5 flex-col border-r border-[#e1eae8] bg-white transition-transform duration-200 lg:static lg:translate-x-0 print:hidden ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex h-20.5 items-center gap-3 border-b border-[#edf2f1] px-6">
            <div className="grid size-10 place-items-center rounded-xl bg-[#004c4c] text-white">
              <Dumbbell size={21} />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight text-[#004c4c]">
                MatCom Bench Press
              </p>
              <p className="text-[11px] font-medium tracking-wide text-[#78908d]">
                MI ENTRENAMIENTO
              </p>
            </div>
            <button
              type="button"
              aria-label="Cerrar menú"
              className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
            >
              <X size={18} />
            </button>
          </div>

          <div className="px-5 pb-3 pt-7">
            <p className="px-3 text-[10px] font-bold uppercase tracking-[1.5px] text-[#8aa09d]">
              Espacio personal
            </p>
          </div>

          <nav className="flex-1 space-y-1 px-3" aria-label="Navegación del cliente">
            {CLIENT_NAVIGATION.map((item) => {
              const Icon = item.icon
              const active = section === item.id

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                    active
                      ? 'bg-[#e8f4f2] text-[#00645d]'
                      : 'text-[#607976] hover:bg-[#f4f8f7] hover:text-[#004c4c]'
                  }`}
                >
                  <Icon size={18} strokeWidth={active ? 2.3 : 1.9} />
                  <span>{item.label}</span>
                  {item.id === 'routines' && pendingAdjustmentsCount > 0 && (
                    <span className="ml-auto rounded-full bg-[#fff2dc] px-2 py-0.5 text-[10px] font-bold text-[#9a6415]">
                      {pendingAdjustmentsCount}
                    </span>
                  )}
                  {active && item.id !== 'routines' && (
                    <span className="ml-auto size-1.5 rounded-full bg-[#00a699]" />
                  )}
                </button>
              )
            })}
          </nav>

          <div className="m-4 rounded-2xl bg-[#f1f7f6] p-4">
            <div className="mb-2 flex items-center gap-2 text-[#00766d]">
              <Sparkles size={16} />
              <span className="text-xs font-bold">Tu constancia cuenta</span>
            </div>
            <p className="text-xs leading-5 text-[#69817e]">
              Consulta tu rutina activa durante la sesión y registra cada avance.
            </p>
          </div>

          <div className="border-t border-[#edf2f1] p-4">
            <div className="flex items-center gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#d9eeeb] text-sm font-bold text-[#00645d]">
                {userName.slice(0, 1).toUpperCase() || 'C'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#244c49]">{userName}</p>
                <p className="truncate text-xs text-[#829693]">
                  {locationName ?? 'Cliente'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                onClick={onLogout}
                className="rounded-lg p-2 text-[#78908d] transition hover:bg-red-50 hover:text-red-600"
              >
                <LogOut size={17} />
              </button>
            </div>
          </div>
        </aside>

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