'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Button as BareButton } from '@ui-sdk/react/button'
import { ChartColumn, Grid2x2 } from 'lucide-react'

import { cn } from '@/components/panelo-ui/lib/utils'

import { against, card, focusRing, money, priciest, routers, rows, surplusLost, type Row, type RouterKey } from './bench-data'

/* -------------------------------------------------------------------------- */
/*  The bench, adapted from Panelo's balance chart. One group of bars per      */
/*  model. Each bar is a router's cost as a share of the priciest router for   */
/*  that model, so bars compare routers within a model, never across models.   */
/*  Hover previews, click or arrow keys pin. The table view is the same data.  */
/* -------------------------------------------------------------------------- */

const ticks = [100, 75, 50, 25, 0]
const last = rows.length - 1

const swatch = (key: RouterKey, row: Row) =>
    key === 'surplus' ? (surplusLost(row) ? 'bg-tone-orange-solid' : 'bg-red') : key === 'openrouter' ? 'bg-foreground/55' : 'bg-foreground/25'

export function BenchChart({ className }: { className?: string }) {
    const [hover, setHover] = useState<number | null>(null)
    const [pinned, setPinned] = useState(0)
    const [view, setView] = useState<'chart' | 'table'>('chart')
    // The bars grow once, the first time the chart comes into view.
    const plot = useRef<HTMLDivElement>(null)
    const [grown, setGrown] = useState(false)
    useEffect(() => {
        const el = plot.current
        if (!el || grown) return
        const seen = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) {
                setGrown(true)
                seen.disconnect()
            }
        }, { threshold: 0.3 })
        seen.observe(el)
        return () => seen.disconnect()
    }, [grown, view])
    const headingId = useId()

    const active = hover ?? pinned
    const row = rows[active]

    const onKeyDown = (event: React.KeyboardEvent) => {
        const next = ({ ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: last } as Record<string, number>)[event.key]
        if (next === undefined) return
        event.preventDefault()
        setHover(null)
        setPinned(Math.min(last, Math.max(0, next)))
    }

    const stats = [
        { label: 'Model', value: row.model, mono: true },
        { label: 'Surplus', value: money(row.surplus), mono: true },
        { label: 'OpenRouter', value: money(row.openrouter), mono: true },
        { label: 'Against OpenRouter', value: against(row.diff), mono: true, tone: row.diff < 0 ? 'text-tone-orange-fg' : 'text-tone-green-fg' },
    ]

    return (
        <section aria-labelledby={headingId} className={cn(card, '@container flex flex-col p-4 sm:p-6', className)}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h3 id={headingId} className="text-base font-medium tracking-tight">
                        Cost per 1M tokens, one real run
                    </h3>
                    <p className="mt-1 text-[13px] leading-5 text-muted-foreground">24 November 2026 &middot; 10 requests per model per router</p>
                </div>
                <div role="group" aria-label="View" className="flex shrink-0 gap-1">
                    {(
                        [
                            ['chart', 'Chart view', ChartColumn],
                            ['table', 'Table view', Grid2x2],
                        ] as const
                    ).map(([value, label, Icon]) => (
                        <BareButton
                            key={value}
                            aria-label={label}
                            aria-pressed={view === value}
                            onClick={() => setView(value)}
                            className={cn(
                                'relative grid size-8 place-items-center rounded-md transition-[color,background-color] duration-150 after:absolute after:-inset-1.5 after:content-[""]',
                                focusRing,
                                view === value ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                            )}
                        >
                            <Icon className="size-4" aria-hidden="true" />
                        </BareButton>
                    ))}
                </div>
            </div>

            {view === 'table' ? (
                <div className="mt-6 overflow-x-auto">
                    <table className="w-full min-w-[30rem] text-sm">
                        <caption className="sr-only">Cost per 1M tokens by model and router</caption>
                        <thead>
                            <tr className="border-b border-border/70 text-xs text-muted-foreground">
                                <th scope="col" className="py-2 text-left font-medium">Model</th>
                                {routers.map((r) => (
                                    <th key={r.key} scope="col" className="py-2 text-right font-medium">{r.label}</th>
                                ))}
                                <th scope="col" className="py-2 text-right font-medium">Against OpenRouter</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/70 font-mono tabular-nums">
                            {rows.map((r) => (
                                <tr key={r.model}>
                                    <th scope="row" className="py-2.5 pr-3 text-left font-medium">{r.model}</th>
                                    <td className="py-2.5 text-right font-semibold">{money(r.surplus)}</td>
                                    <td className="py-2.5 text-right text-muted-foreground">{money(r.openrouter)}</td>
                                    <td className="py-2.5 text-right text-muted-foreground">{money(r.ramp)}</td>
                                    <td className={cn('py-2.5 text-right font-semibold', r.diff < 0 ? 'text-tone-orange-fg' : 'text-tone-green-fg')}>{against(r.diff)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <>
                    {/* The pinned model, read out. */}
                    <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 @2xl:flex @2xl:gap-0">
                        {stats.map((s, i) => (
                            <div key={s.label} className={cn('min-w-0 @2xl:border-l @2xl:border-border/70 @2xl:px-5 @2xl:first:border-l-0 @2xl:first:pl-0', i === 0 && '@2xl:min-w-48')}>
                                <dt className="text-[11px] leading-4 text-muted-foreground">{s.label}</dt>
                                <dd className={cn('mt-1 truncate text-base font-semibold tracking-tight tabular-nums @lg:text-lg', s.mono && 'font-mono', s.tone)}>{s.value}</dd>
                            </div>
                        ))}
                    </dl>

                    <div className="mt-8 overflow-x-auto pt-2 pb-1">
                        <div className="min-w-[26rem]">
                            <div className="flex h-64">
                                <div aria-hidden="true" className="relative w-10 shrink-0 text-[11px] text-muted-foreground tabular-nums">
                                    {ticks.map((v) => (
                                        <span key={v} className="absolute left-0 -translate-y-1/2" style={{ top: `${100 - v}%` }}>
                                            {v}%
                                        </span>
                                    ))}
                                </div>
                                <div
                                    role="slider"
                                    tabIndex={0}
                                    aria-label="Model"
                                    aria-valuemin={0}
                                    aria-valuemax={last}
                                    aria-valuenow={active}
                                    aria-valuetext={`${row.model}: Surplus ${money(row.surplus)}, OpenRouter ${money(row.openrouter)}, Ramp ${money(row.ramp)}, ${against(row.diff)} than OpenRouter`}
                                    onKeyDown={onKeyDown}
                                    onPointerLeave={() => setHover(null)}
                                    className={cn('relative flex-1 rounded-sm', focusRing, 'focus-visible:ring-offset-4 focus-visible:ring-offset-card')}
                                >
                                    {ticks.map((v) => (
                                        <div key={v} aria-hidden="true" className="absolute inset-x-0 border-t border-border/60" style={{ top: `${100 - v}%` }} />
                                    ))}
                                    <div ref={plot} className={cn('absolute inset-0 flex', grown && 'grown')}>
                                        {rows.map((r, i) => {
                                            const on = i === active
                                            const max = priciest(r)
                                            return (
                                                <div
                                                    key={r.model}
                                                    onPointerEnter={() => setHover(i)}
                                                    onClick={() => setPinned(i)}
                                                    className={cn('flex h-full flex-1 cursor-pointer items-end justify-center gap-1 rounded-md px-1.5 transition-colors duration-150', on && 'bg-muted/60')}
                                                >
                                                    {routers.map((router) => {
                                                        const v = r[router.key]
                                                        if (v == null)
                                                            return <div key={router.key} title="Not listed" className="h-1.5 w-full max-w-4 rounded-[3px] border border-dashed border-foreground/30" />
                                                        return (
                                                            <div
                                                                key={router.key}
                                                                className={cn('grow w-full max-w-4 rounded-[4px]', swatch(router.key, r), on ? 'opacity-100' : 'opacity-45')}
                                                                style={{ height: `${Math.max(1.2, (v / max) * 100)}%`, transitionDelay: grown ? `${(i * 3 + routers.indexOf(router)) * 30}ms, 0ms` : undefined }}
                                                            />
                                                        )
                                                    })}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </div>
                            <div aria-hidden="true" className="mt-3 flex pl-10 text-[11px] leading-4 text-muted-foreground">
                                {rows.map((r, i) => (
                                    <span key={r.model} className={cn('min-w-0 flex-1 truncate text-center', i === active && 'font-semibold text-foreground')}>
                                        {r.short}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                        {routers.map((router) => (
                            <span key={router.key} className="flex items-center gap-2">
                                <span className={cn('size-2.5 rounded-[3px]', swatch(router.key, rows[0]))} aria-hidden />
                                {router.label}
                            </span>
                        ))}
                        <span className="flex items-center gap-2">
                            <span className="size-2.5 rounded-[3px] bg-tone-orange-solid" aria-hidden />
                            Surplus, where it cost more
                        </span>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-muted-foreground">
                        Each bar is a router&apos;s cost as a share of the priciest router for that model. Compare bars within a model, not across models.
                    </p>
                </>
            )}
        </section>
    )
}
