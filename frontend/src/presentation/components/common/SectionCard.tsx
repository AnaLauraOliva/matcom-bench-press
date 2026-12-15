import type { ReactNode } from 'react'

/** Tarjeta blanca que envuelve el contenido de una sección del panel. */
function SectionCard({ children }: { children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#e3ecea] bg-white p-5 sm:p-6">
      {children}
    </section>
  )
}

export default SectionCard
