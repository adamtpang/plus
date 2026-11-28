'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, Moon, Star, Sun } from 'lucide-react'

import { Button } from '@/components/panelo-ui/ui/button'
import { cn } from '@/components/panelo-ui/lib/utils'

/** Light and dark. Follows the system until you choose. */
export function ThemeToggle() {
    const [dark, setDark] = useState<boolean | null>(null)
    useEffect(() => setDark(document.documentElement.dataset.theme === 'dark'), [])

    function flip() {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
        document.documentElement.dataset.theme = next
        setDark(next === 'dark')
        try {
            localStorage.setItem('theme', next)
        } catch {}
    }

    return (
        <Button variant="ghost" size="icon" className="size-9 rounded-lg" aria-label="Switch between light and dark" onClick={flip}>
            {dark ? <Sun /> : <Moon />}
        </Button>
    )
}

/** The GitHub link, with the star count once GitHub answers. The link works either way. */
export function GitHubStars() {
    const [stars, setStars] = useState<number | null>(null)
    useEffect(() => {
        fetch('https://api.github.com/repos/adamtpang/plus')
            .then((r) => (r.ok ? r.json() : null))
            .then((repo) => {
                if (repo && Number.isFinite(repo.stargazers_count)) setStars(repo.stargazers_count)
            })
            .catch(() => {})
    }, [])

    return (
        <Button asChild variant="outline" size="sm" className="rounded-lg">
            <a href="https://github.com/adamtpang/plus">
                <Star aria-hidden />
                GitHub
                {stars != null ? <span className="font-mono tabular-nums text-muted-foreground">{stars}</span> : null}
            </a>
        </Button>
    )
}

const INSTALL = {
    unix: 'curl -fsSL https://raw.githubusercontent.com/adamtpang/plus/main/cli/install.sh | sh',
    win: 'irm https://raw.githubusercontent.com/adamtpang/plus/main/cli/install.ps1 | iex',
} as const

/** The one-line installer, for the visitor's system, with a copy button. */
export function InstallBox() {
    const [os, setOs] = useState<keyof typeof INSTALL>('unix')
    const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

    useEffect(() => {
        if (/Win/i.test(navigator.platform || navigator.userAgent)) setOs('win')
    }, [])

    async function copy() {
        try {
            await navigator.clipboard.writeText(INSTALL[os])
            setState('copied')
        } catch {
            setState('failed')
        }
        setTimeout(() => setState('idle'), 1600)
    }

    return (
        <div className="overflow-hidden rounded-2xl bg-code text-code-fg shadow-2xl shadow-black/30 ring-1 ring-white/10">
            <div role="tablist" aria-label="Your system" className="flex border-b border-white/10 text-sm">
                {(
                    [
                        ['unix', 'Mac / Linux'],
                        ['win', 'Windows'],
                    ] as const
                ).map(([key, label]) => (
                    <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={os === key}
                        onClick={() => setOs(key)}
                        className={cn(
                            'cursor-pointer px-4 py-2.5 font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60',
                            os === key ? 'bg-white/10 text-code-fg' : 'text-code-muted hover:text-code-fg',
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <div className="flex items-center gap-2 p-2 pl-4">
                <code className="min-w-0 flex-1 overflow-x-auto py-2 font-mono text-[13px] whitespace-nowrap">
                    <span className="text-red select-none">$ </span>
                    {INSTALL[os]}
                </code>
                <button
                    type="button"
                    onClick={copy}
                    className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-red px-3 text-sm font-semibold text-red-ink transition-transform duration-100 hover:bg-red-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:translate-y-px"
                >
                    {state === 'copied' ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                    {state === 'copied' ? 'Copied' : state === 'failed' ? 'Select it' : 'Copy'}
                </button>
            </div>
        </div>
    )
}
