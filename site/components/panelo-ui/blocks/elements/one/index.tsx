'use client'

import { useState } from 'react'
import { Check, Clock, Copy, Plus } from 'lucide-react'

import { Button } from '@/components/panelo-ui/ui/button'
import { cn } from '@/components/panelo-ui/lib/utils'

import { tools, type Tool } from './data'

/* Panelo's agent card, as a launcher card: what the command starts, when it last ran for real, and a copy button. */
function ToolCard({ tool, className }: { tool: Tool; className?: string }) {
    const [copied, setCopied] = useState(false)

    async function copy() {
        try {
            await navigator.clipboard.writeText(tool.command)
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
        } catch {
            /* The command is on the card; nothing else to do. */
        }
    }

    return (
        <div className={cn('flex flex-col rounded-2xl border bg-card', className)}>
            <div className="flex flex-1 flex-col gap-4 p-5">
                <div className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red to-red-deep">
                        <Plus className="size-4 text-red-ink" strokeWidth={3} aria-hidden />
                    </div>
                    <div className="flex min-w-0 flex-col">
                        <code className="truncate font-mono text-sm font-semibold text-foreground">{tool.command}</code>
                        <span className="text-sm text-muted-foreground">{tool.name}</span>
                    </div>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">{tool.description}</p>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border/50 px-5 py-3">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="size-3.5" aria-hidden />
                    <span className="text-xs">{tool.ranOn ? `Ran for real, ${tool.ranOn}` : 'Generic, not tested per tool'}</span>
                </div>
                <Button variant="outline" size="icon" className="size-7 rounded-lg" aria-label={`Copy ${tool.command}`} onClick={copy}>
                    {copied ? <Check className="size-3.5 text-tone-green-fg" /> : <Copy className="size-3.5" />}
                </Button>
            </div>
        </div>
    )
}

export default function ToolsSection() {
    return (
        <section id="tools" aria-labelledby="tools-heading" className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="flex max-w-2xl flex-col gap-3">
                <p className="text-xs font-semibold tracking-[0.22em] text-red uppercase">Bring your own agent</p>
                <h2 id="tools-heading" className="text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl">
                    One word in front of the tool you already use.
                </h2>
                <p className="text-base leading-relaxed text-pretty text-muted-foreground">
                    plus sets the tool&apos;s own settings and starts it. It checks your key first, so a bad key stops with a clear message instead of a confusing error from inside the tool. Nothing is written to any config file.
                </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {tools.map((tool, i) => (
                    <ToolCard key={tool.id} tool={tool} className={i === 0 ? 'shadow-lg shadow-red/10 ring-1 ring-red/30' : undefined} />
                ))}
            </div>
        </section>
    )
}
