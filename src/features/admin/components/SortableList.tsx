import { useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'
import { useReorderRows } from '../api'

interface SortableListProps<T extends { id: string }> {
  /** Table name understood by the admin_reorder RPC. */
  table: string
  rows: T[]
  renderItem: (row: T, index: number) => ReactNode
  /** Human label used for accessible reorder buttons. */
  itemLabel?: (row: T) => string
  className?: string
  itemClassName?: string
}

/**
 * Drag-and-drop + keyboard-friendly reorderable list. Native HTML5 drag is
 * started from the grip handle; up/down buttons offer an accessible fallback.
 * Order changes are persisted atomically through the admin_reorder RPC.
 */
export function SortableList<T extends { id: string }>({
  table,
  rows,
  renderItem,
  itemLabel,
  className,
  itemClassName,
}: SortableListProps<T>) {
  const reorder = useReorderRows(table)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  const signature = rows.map((row) => row.id).join(',')
  const [local, setLocal] = useState<{ signature: string; ids: string[] }>(() => ({
    signature,
    ids: rows.map((row) => row.id),
  }))

  // Re-sync the local order when rows are added, removed or re-ordered by the server.
  if (local.signature !== signature) {
    setLocal({ signature, ids: rows.map((row) => row.id) })
  }

  const byId = new Map(rows.map((row) => [row.id, row]))
  const ordered = local.ids.map((id) => byId.get(id)).filter((row): row is T => Boolean(row))

  function commit(next: T[]) {
    const nextIds = next.map((row) => row.id)
    setLocal({ signature, ids: nextIds })
    if (nextIds.join(',') === signature) return
    reorder.mutate(
      { table, ids: nextIds },
      {
        onError: (error) => {
          setLocal({ signature, ids: rows.map((row) => row.id) })
          toast.error(getErrorMessage(error))
        },
      },
    )
  }

  function moveTo(id: string, targetIndex: number) {
    const from = ordered.findIndex((row) => row.id === id)
    if (from < 0 || targetIndex < 0 || targetIndex >= ordered.length || from === targetIndex) return
    const next = [...ordered]
    const [moved] = next.splice(from, 1)
    next.splice(targetIndex, 0, moved!)
    commit(next)
  }

  if (ordered.length === 0) return null

  return (
    <ol className={cn('grid gap-3', className)}>
      {ordered.map((row, index) => {
        const label = itemLabel?.(row) ?? 'item'
        const isDragging = draggingId === row.id
        const isOver = overId === row.id && draggingId !== row.id
        return (
          <li
            key={row.id}
            onDragOver={(event) => {
              if (!draggingId) return
              event.preventDefault()
              event.dataTransfer.dropEffect = 'move'
              if (overId !== row.id) setOverId(row.id)
            }}
            onDragLeave={(event) => {
              if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
              if (overId === row.id) setOverId(null)
            }}
            onDrop={(event) => {
              event.preventDefault()
              const dragged = draggingId || event.dataTransfer.getData('text/plain')
              setDraggingId(null)
              setOverId(null)
              if (dragged) moveTo(dragged, index)
            }}
            className={cn(
              'flex items-stretch gap-2 rounded-2xl border border-border bg-card/75 shadow-soft transition-all sm:gap-3',
              isDragging && 'opacity-45',
              isOver && 'border-primary/60 ring-2 ring-primary/20',
              itemClassName,
            )}
          >
            <div className="flex shrink-0 flex-col items-center justify-center gap-1 pl-2 pr-0.5 sm:pl-2.5">
              <button
                type="button"
                draggable={!reorder.isPending}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', row.id)
                  setDraggingId(row.id)
                }}
                onDragEnd={() => {
                  setDraggingId(null)
                  setOverId(null)
                }}
                aria-label={`Drag to reorder ${label}`}
                title="Drag to reorder"
                className="cursor-grab touch-none rounded-md p-1 text-muted-foreground/70 transition-colors hover:bg-accent hover:text-foreground active:cursor-grabbing"
              >
                <GripVertical className="size-4" aria-hidden="true" />
              </button>
              <span className="font-mono text-[0.6rem] text-muted-foreground/70">{String(index + 1).padStart(2, '0')}</span>
            </div>

            <div className="min-w-0 flex-1 py-2.5 pr-2 sm:py-3">{renderItem(row, index)}</div>

            <div className="flex shrink-0 flex-col items-center justify-center gap-0.5 border-l border-border/60 px-1 sm:px-1.5">
              <button
                type="button"
                onClick={() => moveTo(row.id, index - 1)}
                disabled={index === 0 || reorder.isPending}
                aria-label={`Move ${label} up`}
                title="Move up"
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
              >
                <ArrowUp className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => moveTo(row.id, index + 1)}
                disabled={index === ordered.length - 1 || reorder.isPending}
                aria-label={`Move ${label} down`}
                title="Move down"
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
              >
                <ArrowDown className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
