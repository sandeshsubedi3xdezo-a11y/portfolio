import { useMemo, useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Inbox,
  Mail,
  MailOpen,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAdminRows, useDeleteRow, useSaveRow } from '@/features/admin/api'
import { AdminErrorState, AdminListSkeleton, AdminPageHeader } from '@/features/admin/components/AdminUI'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { cn, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/States'
import type { ContactMessage } from '@/types/portfolio'

type InboxFilter = 'all' | 'unread' | 'archived'

const FILTERS: Array<{ id: InboxFilter; label: string }> = [
  { id: 'all', label: 'Inbox' },
  { id: 'unread', label: 'Unread' },
  { id: 'archived', label: 'Archived' },
]

function messageDate(value: string | undefined): string {
  return formatDate(value, 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function MessageListItem({
  message,
  active,
  onOpen,
}: {
  message: ContactMessage
  active: boolean
  onOpen: () => void
}) {
  const unread = !message.is_read && !message.is_archived
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        aria-current={active ? 'true' : undefined}
        className={cn(
          'group flex w-full items-start gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all',
          active
            ? 'border-primary/45 bg-primary/8 shadow-soft ring-1 ring-primary/15'
            : 'border-border bg-card/70 hover:border-primary/30 hover:bg-accent/40',
        )}
      >
        <span
          className={cn(
            'mt-1.5 size-2 shrink-0 rounded-full',
            unread ? 'bg-[#f0b35c]' : 'bg-border',
          )}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span
              className={cn(
                'truncate text-sm text-foreground',
                unread ? 'font-bold' : 'font-semibold',
              )}
            >
              {message.name}
            </span>
            <time
              dateTime={message.created_at}
              className="shrink-0 font-mono text-[0.62rem] text-muted-foreground/80"
            >
              {formatDate(message.created_at, 'en-US', { month: 'short', day: 'numeric' })}
            </time>
          </span>
          <span
            className={cn(
              'mt-0.5 block truncate text-xs',
              unread ? 'font-semibold text-foreground/90' : 'font-medium text-muted-foreground',
            )}
          >
            {message.subject}
          </span>
          <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted-foreground/85">
            {message.message}
          </span>
        </span>
      </button>
    </li>
  )
}

export default function InboxPage() {
  const query = useAdminRows<ContactMessage>('contact_messages')
  const save = useSaveRow<ContactMessage>('contact_messages')
  const remove = useDeleteRow('contact_messages')

  const [filter, setFilter] = useState<InboxFilter>('all')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  useSeo({ title: 'Inbox · Portfolio Studio', noindex: true })

  const rows = useMemo(() => query.data ?? [], [query.data])

  const counts = useMemo(() => {
    const inbox = rows.filter((message) => !message.is_archived)
    return {
      all: inbox.length,
      unread: inbox.filter((message) => !message.is_read).length,
      archived: rows.filter((message) => message.is_archived).length,
    }
  }, [rows])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return rows.filter((message) => {
      if (filter === 'archived') {
        if (!message.is_archived) return false
      } else {
        if (message.is_archived) return false
        if (filter === 'unread' && message.is_read) return false
      }
      if (!term) return true
      return `${message.name} ${message.email} ${message.subject} ${message.message}`.toLowerCase().includes(term)
    })
  }, [filter, rows, search])

  const selected = filtered.find((message) => message.id === selectedId) ?? null

  async function updateMessage(message: ContactMessage, values: Partial<ContactMessage>, successMessage?: string) {
    try {
      await save.mutateAsync({ id: message.id, values })
      if (successMessage) toast.success(successMessage)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  function openMessage(message: ContactMessage) {
    setSelectedId(message.id)
    if (!message.is_read) {
      // Opening a message marks it as read; failures are surfaced but never block reading.
      void updateMessage(message, { is_read: true })
    }
  }

  function changeFilter(next: InboxFilter) {
    setFilter(next)
    setSelectedId(null)
  }

  const replyHref = selected
    ? `mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`
    : undefined

  return (
    <div>
      <AdminPageHeader
        title="Inbox"
        description="Every message sent through your public contact form. Reply by email, archive what is handled or delete spam."
        actions={
          <Button type="button" variant="secondary" size="sm" onClick={() => void query.refetch()}>
            <RefreshCw className={cn('size-3.5', query.isFetching && 'animate-spin')} aria-hidden="true" />
            Refresh
          </Button>
        }
      />

      {query.isPending ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <AdminListSkeleton rows={5} />
          </div>
          <div className="hidden lg:col-span-7 lg:block">
            <div className="h-full min-h-96 rounded-2xl border border-border bg-card/60" />
          </div>
        </div>
      ) : query.isError ? (
        <AdminErrorState description={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className={cn('min-w-0 lg:col-span-5', selected && 'hidden lg:block')}>
            <div className="mb-4 grid gap-3">
              <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-border bg-muted/40 p-1">
                {FILTERS.map((item) => {
                  const active = filter === item.id
                  const count = counts[item.id]
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => changeFilter(item.id)}
                      aria-pressed={active}
                      className={cn(
                        'inline-flex h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-all',
                        active
                          ? 'bg-card text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {item.label}
                      <span
                        className={cn(
                          'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[0.6rem]',
                          active ? 'bg-primary/12 text-primary-ink' : 'bg-background/70 text-muted-foreground',
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email, subject or message"
                  aria-label="Search messages"
                  className="pl-10"
                />
              </div>
            </div>

            {rows.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Your inbox is empty"
                description="When someone sends you a note through the contact form, it arrives here and in your overview."
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No messages match"
                description={
                  search.trim()
                    ? `Nothing found for “${search.trim()}”. Try a different search or filter.`
                    : filter === 'unread'
                      ? 'You are all caught up — no unread messages.'
                      : filter === 'archived'
                        ? 'No messages have been archived yet.'
                        : 'No messages to show.'
                }
                action={
                  search.trim() || filter !== 'all' ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSearch('')
                        changeFilter('all')
                      }}
                    >
                      Clear filters
                    </Button>
                  ) : undefined
                }
                className="py-10"
              />
            ) : (
              <ul className="grid max-h-[calc(100vh-17rem)] gap-2 overflow-y-auto pr-0.5 lg:max-h-[calc(100vh-15rem)]">
                {filtered.map((message) => (
                  <MessageListItem
                    key={message.id}
                    message={message}
                    active={selected?.id === message.id}
                    onOpen={() => openMessage(message)}
                  />
                ))}
              </ul>
            )}
          </section>

          <section className={cn('min-w-0 lg:col-span-7', !selected && 'hidden lg:block')}>
            {selected ? (
              <article className="rounded-2xl border border-border bg-card/75 p-5 shadow-soft backdrop-blur sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="lg:hidden"
                    onClick={() => setSelectedId(null)}
                  >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Back to inbox
                  </Button>
                  <div className="flex flex-wrap items-center gap-2">
                    {selected.is_archived ? (
                      <Badge variant="secondary">Archived</Badge>
                    ) : selected.is_read ? (
                      <Badge variant="secondary">Read</Badge>
                    ) : (
                      <Badge variant="warning">Unread</Badge>
                    )}
                    <span className="font-mono text-[0.66rem] text-muted-foreground">
                      {messageDate(selected.created_at)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button asChild size="sm" variant="secondary">
                      <a href={replyHref}>
                        <Send className="size-3.5" aria-hidden="true" />
                        Reply
                      </a>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        void updateMessage(
                          selected,
                          { is_read: !selected.is_read },
                          selected.is_read ? 'Marked as unread' : 'Marked as read',
                        )
                      }
                      title={selected.is_read ? 'Mark as unread' : 'Mark as read'}
                    >
                      {selected.is_read ? (
                        <Mail className="size-3.5" aria-hidden="true" />
                      ) : (
                        <MailOpen className="size-3.5" aria-hidden="true" />
                      )}
                      {selected.is_read ? 'Unread' : 'Read'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        void updateMessage(
                          selected,
                          { is_archived: !selected.is_archived, is_read: true },
                          selected.is_archived ? 'Message restored to inbox' : 'Message archived',
                        )
                      }
                    >
                      {selected.is_archived ? (
                        <ArchiveRestore className="size-3.5" aria-hidden="true" />
                      ) : (
                        <Archive className="size-3.5" aria-hidden="true" />
                      )}
                      {selected.is_archived ? 'Restore' : 'Archive'}
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => setConfirmOpen(true)}
                      aria-label="Delete message"
                      title="Delete message"
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <header className="mt-5">
                  <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
                    {selected.subject}
                  </h2>
                  <div className="mt-3 flex items-center gap-3 rounded-2xl border border-border/70 bg-background/45 px-4 py-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 font-display text-sm font-semibold text-primary-ink">
                      {selected.name.trim().slice(0, 1).toUpperCase() || '?'}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{selected.name}</p>
                      <a
                        href={`mailto:${selected.email}`}
                        className="block truncate font-mono text-xs text-primary-ink transition-colors hover:text-foreground"
                      >
                        {selected.email}
                      </a>
                    </div>
                  </div>
                </header>

                <div className="mt-6 whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed text-foreground/90">
                  {selected.message}
                </div>

                <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-5">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Replying opens your email app and sends from your own address.
                  </p>
                  <Button asChild size="sm">
                    <a href={replyHref}>
                      <Send className="size-3.5" aria-hidden="true" />
                      Reply to {selected.name.split(' ')[0] || 'sender'}
                    </a>
                  </Button>
                </footer>

                <ConfirmDialog
                  open={confirmOpen}
                  onOpenChange={setConfirmOpen}
                  title="Delete this message?"
                  description={`The message from ${selected.name} (${selected.email}) will be permanently deleted. This cannot be undone.`}
                  confirmLabel="Delete message"
                  onConfirm={async () => {
                    await remove.mutateAsync(selected.id)
                    setSelectedId(null)
                    toast.success('Message deleted')
                  }}
                />
              </article>
            ) : (
              <div className="flex h-full min-h-96 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl border border-border bg-card text-muted-foreground shadow-xs">
                  <MailOpen className="size-5" aria-hidden="true" />
                </span>
                <p className="mt-4 text-base font-semibold text-foreground">Choose a message to read</p>
                <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">
                  Select a conversation on the left. Opening it marks it as read; archive or delete it once handled.
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
