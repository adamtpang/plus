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
        <Button variant="ghost" size="icon" className="relative size-9 rounded-none after:absolute after:-inset-1 after:content-['']" aria-label="Switch between light and dark" onClick={flip}>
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
        <Button asChild variant="outline" size="sm" className="relative rounded-none after:absolute after:-inset-1.5 after:content-['']">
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
        setTimeout(() => setState('idle'), 1500)
    }

    return (
        <div className="overflow-hidden bg-code text-code-fg ring-1 ring-white/15">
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
                            'cursor-pointer px-4 py-3 font-medium transition-[color,background-color] duration-150 active:bg-white/15',
                            os === key ? 'bg-white/10 text-code-fg' : 'text-code-muted hover:bg-white/5 hover:text-code-fg',
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <div className="flex items-center gap-2 p-2 pl-4">
                <code className="min-w-0 flex-1 overflow-x-auto py-2 pr-6 font-mono text-[13px] whitespace-nowrap [mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)]">
                    <span className="text-red select-none">$ </span>
                    {INSTALL[os]}
                </code>
                <button
                    type="button"
                    onClick={copy}
                    className="relative flex h-9 shrink-0 cursor-pointer items-center gap-1.5 bg-red px-3 text-sm font-semibold text-red-ink hover:bg-red-deep after:absolute after:-inset-1 after:content-['']"
                >
                    <span key={state} className="swap flex items-center gap-1.5">
                        {state === 'copied' ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                        {state === 'copied' ? 'Copied' : state === 'failed' ? 'Select it' : 'Copy'}
                    </span>
                </button>
            </div>
        </div>
    )
}

/** Marks the page as scrolled, so the header can show its edge. */
export function ScrollEdge() {
    useEffect(() => {
        const update = () => {
            if (window.scrollY > 4) document.documentElement.dataset.scrolled = ''
            else delete document.documentElement.dataset.scrolled
        }
        update()
        window.addEventListener('scroll', update, { passive: true })
        return () => window.removeEventListener('scroll', update)
    }, [])
    return null
}
