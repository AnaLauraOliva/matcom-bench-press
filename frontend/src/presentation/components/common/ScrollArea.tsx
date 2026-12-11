import type { HTMLAttributes, ReactNode } from 'react'

type ScrollAreaProps = HTMLAttributes<HTMLElement> & {
  /** Etiqueta semántica del contenedor deslizante. */
  as?: 'div' | 'nav' | 'section'
  children: ReactNode
}

/**
 * Contenedor con desplazamiento y la barra fina propia del proyecto.
 * El desbordamiento (`overflow-x-auto`, `overflow-y-auto`, …) lo define quien lo usa.
 */
function ScrollArea({ as: Tag = 'div', className = '', children, ...rest }: ScrollAreaProps) {
  return (
    <Tag className={`scroll-area ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

export default ScrollArea
