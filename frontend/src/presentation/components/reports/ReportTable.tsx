import { useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'

import ScrollArea from '../common/ScrollArea'

export type ReportColumn<T> = {
  key: string
  label: string
  /** Texto o número que se usa para ordenar la columna. */
  value: (row: T) => string | number
  /** Contenido de la celda cuando no basta con el texto de `value`. */
  render?: (row: T) => ReactNode
}

type ReportTableProps<T> = {
  columns: ReportColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  emptyMessage?: string
  /** Título accesible de la tabla; se oculta visualmente. */
  caption?: string
}

/** Tabla de reportes con columnas ordenables por el usuario (RF-32). */
function ReportTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = 'No hay datos para los filtros seleccionados.',
  caption,
}: ReportTableProps<T>) {
  const [sortKey, setSortKey] = useState(columns[0]?.key ?? '')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  const sortedRows = useMemo(() => {
    const column = columns.find((item) => item.key === sortKey)
    if (!column) return rows

    const factor = sortDirection === 'asc' ? 1 : -1
    return [...rows].sort((left, right) => {
      const a = column.value(left)
      const b = column.value(right)
      if (typeof a === 'number' && typeof b === 'number') {
        return (a - b) * factor
      }
      return String(a).localeCompare(String(b), 'es') * factor
    })
  }, [columns, rows, sortDirection, sortKey])

  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-[#91a29f]">{emptyMessage}</p>
    )
  }

  function toggleSort(key: string) {
    if (key === sortKey) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection('asc')
    }
  }

  return (
    <ScrollArea className="overflow-x-auto">
      <table className="w-full min-w-160 text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-[#edf2f1] text-[11px] uppercase tracking-wider text-[#91a29f]">
            {columns.map((column) => (
              <th key={column.key} scope="col" className="px-3 py-3 font-bold">
                <button
                  type="button"
                  aria-label={`Ordenar por ${column.label}`}
                  onClick={() => toggleSort(column.key)}
                  className="inline-flex items-center gap-1.5 uppercase hover:text-[#004c4c]"
                >
                  <span>{column.label}</span>
                  {sortKey === column.key ? (
                    sortDirection === 'asc' ? (
                      <ArrowUp size={13} className="text-[#00645d]" />
                    ) : (
                      <ArrowDown size={13} className="text-[#00645d]" />
                    )
                  ) : (
                    <ArrowUpDown size={13} className="text-[#9bb2ae]" />
                  )}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => (
            <tr
              key={rowKey(row)}
              className="border-b border-[#f0f4f3] last:border-0"
            >
              {columns.map((column) => (
                <td key={column.key} className="px-3 py-3.5 text-[#52716d]">
                  {column.render ? column.render(row) : column.value(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollArea>
  )
}

export default ReportTable
