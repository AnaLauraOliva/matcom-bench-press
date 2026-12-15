import { useEffect } from 'react'
import { Dumbbell, LogOut, Sparkles, X, type LucideIcon } from 'lucide-react'

import ScrollArea from '../common/ScrollArea'

/** Elemento de navegación de la barra lateral. */
export type AppSidebarItem = {
  id: string
  label: string
  icon: LucideIcon
  /** Contador opcional mostrado a la derecha del elemento. */
  badge?: number
}

/** Grupo de elementos con un título opcional. */
export type AppSidebarGroup = {
  title?: string
  items: AppSidebarItem[]
}

type AppSidebarProps = {
  isOpen: boolean
  onClose: () => void
  groups: AppSidebarGroup[]
  activeId: string
  onSelect: (id: string) => void
  userName: string
  userRole: string
  onLogout: () => void
}

/**
 * Barra lateral común a los paneles de usuario.
 *
 * Se comporta como panel deslizante en cualquier tamaño de pantalla: oculta por
 * defecto, con fondo oscurecido, y se cierra con la X, al pulsar el fondo, al
 * elegir un elemento o con Escape.
 */
function AppSidebar({
  isOpen,
  onClose,
  groups,
  activeId,
  onSelect,
  userName,
  userRole,
  onLogout,
}: AppSidebarProps) {
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  return (
    <>
      {isOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-black/40"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-80 flex-col border-r border-[#e1eae8] bg-white transition-transform duration-200 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-20.5 items-center gap-3 border-b border-[#edf2f1] px-5">
          <div className="grid size-10 place-items-center rounded-xl bg-[#004c4c] text-white">
            <Dumbbell size={21} />
          </div>
          <div>
            <p className="text-lg font-extrabold tracking-tight text-[#004c4c]">MatCom Bench Press</p>
            <p className="text-[11px] font-medium tracking-wide text-[#78908d]">GESTIÓN DE ENTRENAMIENTO</p>
          </div>
          <button
            aria-label="Cerrar menú"
            className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <ScrollArea
          as="nav"
          className="flex-1 space-y-1 overflow-y-auto px-3 pb-4"
          aria-label="Navegación principal"
        >
          {groups.map((group, groupIndex) => (
            <div key={groupIndex}>
              {group.title && (
                <div className="px-5 pb-3 pt-7 text-[10px] font-bold uppercase tracking-[1.5px] text-[#8aa09d]">
                  {group.title}
                </div>
              )}

              {group.items.map((item) => {
                const Icon = item.icon
                const active = activeId === item.id

                return (
                  <button
                    key={item.id}
                    onClick={() => onSelect(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${active ? 'bg-[#e8f4f2] text-[#00645d]' : 'text-[#607976] hover:bg-[#f4f8f7] hover:text-[#004c4c]'}`}
                  >
                    <Icon size={18} strokeWidth={active ? 2.3 : 1.9} />
                    {item.label}
                    {active && item.badge === undefined && (
                      <span className="ml-auto size-1.5 rounded-full bg-[#00a699]" />
                    )}
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="ml-auto rounded-full bg-[#fff2dc] px-2 py-0.5 text-[10px] font-bold text-[#9a6415]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </ScrollArea>

        <div className="m-4 rounded-2xl bg-[#f1f7f6] p-4">
          <div className="mb-2 flex items-center gap-2 text-[#00766d]">
            <Sparkles size={16} />
            <span className="text-xs font-bold">MatCom Bench Press</span>
          </div>
          <p className="text-xs leading-5 text-[#69817e]">
            Organiza tus ejercicios y crea planes de entrenamiento de forma sencilla.
          </p>
        </div>

        <div className="border-t border-[#edf2f1] p-4">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#d9eeeb] text-sm font-bold text-[#00645d]">
              {userName.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#244c49]">{userName}</p>
              <p className="text-xs text-[#829693]">{userRole}</p>
            </div>
            <button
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
    </>
  )
}

export default AppSidebar
