import { useRef, type KeyboardEvent } from 'react'

/** Pestaña de una subsección dentro de una página. */
export type SectionTab<T extends string> = {
  id: T
  label: string
}

/**
 * Pestañas accesibles (`tablist`) con foco móvil y navegación por teclado.
 *
 * Gestiona la selección y el foco; los paneles los renderiza quien lo usa.
 */
function SectionTabs<T extends string>({
  tabs,
  activeId,
  ariaLabel,
  idPrefix,
  onChange,
}: {
  tabs: readonly SectionTab<T>[]
  activeId: T
  ariaLabel: string
  idPrefix: string
  onChange: (id: T) => void
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const selectTab = (index: number) => {
    onChange(tabs[index].id)
    tabRefs.current[index]?.focus()
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const lastIndex = tabs.length - 1
    let nextIndex: number | null = null

    if (event.key === 'ArrowRight') nextIndex = index === lastIndex ? 0 : index + 1
    if (event.key === 'ArrowLeft') nextIndex = index === 0 ? lastIndex : index - 1
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = lastIndex

    if (nextIndex !== null) {
      event.preventDefault()
      selectTab(nextIndex)
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="scroll-area flex gap-1 overflow-x-auto border-b border-[#e3ecea]"
    >
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          ref={(element) => {
            tabRefs.current[index] = element
          }}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${tab.id}`}
          aria-selected={activeId === tab.id}
          tabIndex={activeId === tab.id ? 0 : -1}
          onClick={() => onChange(tab.id)}
          onKeyDown={(event) => handleTabKeyDown(event, index)}
          className="relative flex-none whitespace-nowrap px-4 py-3 text-sm font-semibold text-[#718783] transition after:absolute after:inset-x-0 after:bottom-0 after:h-0.75 after:rounded-t-full after:bg-transparent after:content-[''] hover:text-[#004c4c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00a699] aria-selected:text-[#004c4c] aria-selected:after:bg-[#00a699]"
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

export default SectionTabs
