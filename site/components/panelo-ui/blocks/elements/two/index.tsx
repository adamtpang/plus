'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Check, Command, CornerDownLeft, Search } from 'lucide-react'

import { Button } from '@/components/panelo-ui/ui/button'
import { cn } from '@/components/panelo-ui/lib/utils'

import { commandCount, commandGroups, type CommandItem } from './data'

/* Panelo's command palette, listing every plus command. Enter or a click copies the command. */

type CopyState = { item: CommandItem; ok: boolean } | null

function CommandPalette({ inputRef }: { inputRef: React.RefObject<HTMLInputElement | null> }) {
    const listId = useId()
    const [query, setQuery] = useState('')
    const [activeId, setActiveId] = useState(commandGroups[0].items[0].id)
    const [copied, setCopied] = useState<CopyState>(null)

    const q = query.trim().toLowerCase()
    const groups = commandGroups
        .map((group) => ({ ...group, items: group.items.filter((item) => !q || `${item.command} ${item.sublabel}`.toLowerCase().includes(q)) }))
        .filter((group) => group.items.length > 0)
    const visible = groups.flatMap((group) => group.items)
    const active = visible.find((item) => item.id === activeId) ?? visible[0]

    useEffect(() => {
        if (!copied) return
        const timer = setTimeout(() => setCopied(null), 2400)
        return () => clearTimeout(timer)
    }, [copied])

    async function copy(item: CommandItem) {
        try {
            await navigator.clipboard.writeText(item.command)
            setCopied({ item, ok: true })
        } catch {
            setCopied({ item, ok: false })
        }
    }

    function move(delta: number) {
        if (!visible.length) return
        const at = Math.max(0, visible.indexOf(active))
        setActiveId(visible[(at + delta + visible.length) % visible.length].id)
    }

    function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            move(event.key === 'ArrowDown' ? 1 : -1)
        } else if (event.key === 'Enter' && active) {
            event.preventDefault()
            copy(active)
        } else if (event.key === 'Escape') {
            setQuery('')
        }
    }

    return (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-red/10">
            <div className="flex h-14 items-center gap-3 border-b border-border/60 px-4">
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <input
                    ref={inputRef}
                    role="combobox"
                    aria-label="Search plus commands"
                    aria-expanded
                    aria-controls={listId}
                    aria-activedescendant={active ? `${listId}-${active.id}` : undefined}
                    aria-autocomplete="list"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="Search commands, like bench or savings"
                    className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground sm:text-sm"
                />
                <kbd className="hidden shrink-0 rounded-md border border-border bg-muted px-1.5 py-0.5 font-sans text-xs font-medium text-muted-foreground sm:block">esc</kbd>
            </div>

            <div id={listId} role="listbox" aria-label="plus commands" className="flex h-[360px] flex-col gap-0.5 overflow-y-auto p-2">
                {groups.map((group) => (
                    <div key={group.id} role="group" aria-labelledby={`${listId}-${group.id}`} className="flex flex-col gap-0.5">
                        <p id={`${listId}-${group.id}`} className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">
                            {group.label}
                        </p>
                        {group.items.map((item) => {
                            const selected = item.id === active?.id
                            const Icon = item.icon
                            return (
                                <div
                                    key={item.id}
                                    id={`${listId}-${item.id}`}
                                    role="option"
                                    aria-selected={selected}
                                    onMouseMove={() => setActiveId(item.id)}
                                    onClick={() => {
                                        setActiveId(item.id)
                                        copy(item)
                                    }}
                                    className={cn('flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2', selected && 'bg-muted')}
                                >
                                    <span
                                        className={cn(
                                            'grid size-8 shrink-0 place-items-center rounded-lg ring-1 transition-colors duration-150',
                                            selected ? 'bg-tone-blue-bg text-tone-blue-fg ring-tone-blue-border' : 'bg-background text-muted-foreground ring-border',
                                        )}
                                    >
                                        <Icon className="size-4" strokeWidth={1.75} aria-hidden />
                                    </span>
                                    <span className="flex min-w-0 flex-1 flex-col">
                                        <code className="truncate font-mono text-sm font-medium text-foreground">{item.command}</code>
                                        <span className="truncate text-xs text-muted-foreground">{item.sublabel}</span>
                                    </span>
                                    {selected && (
                                        <span className="hidden shrink-0 items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                                            Copy
                                            <kbd className="grid size-5 place-items-center rounded border border-border bg-background">
                                                <CornerDownLeft className="size-3" aria-hidden />
                                            </kbd>
                                        </span>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                ))}
                {visible.length === 0 && <p className="m-auto text-sm text-muted-foreground">No command matches &ldquo;{query.trim()}&rdquo;</p>}
            </div>

            <div aria-live="polite" className="flex h-10 items-center justify-between gap-3 border-t border-border/60 bg-muted/30 px-4 text-xs text-muted-foreground">
                <span className="flex min-w-0 items-center gap-1.5">
                    {copied?.ok ? <Check className="size-3.5 shrink-0 text-tone-green-fg" aria-hidden /> : null}
                    <span className="truncate">
                        {copied ? (copied.ok ? `Copied: ${copied.item.command}` : `Copy blocked by the browser: ${copied.item.command}`) : 'Enter or click copies a command'}
                    </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-red" aria-hidden />
                    {commandCount} commands, one file
                </span>
            </div>
        </div>
    )
}

export default function CommandsSection() {
    const inputRef = useRef<HTMLInputElement>(null)

    // Cmd+K or Ctrl+K jumps into the palette from anywhere on the page.
    useEffect(() => {
        function onKey(event: KeyboardEvent) {
            if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault()
                inputRef.current?.focus()
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    return (
        <section id="commands" aria-labelledby="commands-heading" className="border-y border-border bg-muted/40">
            <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1fr_1.15fr]">
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-3">
                        <p className="text-xs font-semibold tracking-[0.22em] text-red uppercase">The whole tool</p>
                        <h2 id="commands-heading" className="text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl">
                            Small enough to read in one sitting.
                        </h2>
                        <p className="text-base leading-relaxed text-pretty text-muted-foreground">
                            One JavaScript file, no dependencies, 73 tests that run on Windows, Mac and Linux. Sign-up and top-up happen in the terminal too.
                        </p>
                    </div>
                    <div>
                        <Button className="rounded-lg" onClick={() => inputRef.current?.focus()}>
                            <Command aria-hidden />
                            Search the commands
                            <kbd className="ml-1 rounded border border-primary-foreground/25 bg-primary-foreground/10 px-1.5 py-0.5 font-sans text-xs font-medium text-primary-foreground/85">Ctrl K</kbd>
                        </Button>
                    </div>
                </div>
                <CommandPalette inputRef={inputRef} />
            </div>
        </section>
    )
}
