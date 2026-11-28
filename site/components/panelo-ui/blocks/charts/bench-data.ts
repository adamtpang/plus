/* One real run of `plus bench`, 24 November 2026: ten requests per model per router.
   Dollars per 1M tokens. null means the router does not list the model.
   `diff` is Surplus against OpenRouter in percent, from the unrounded costs (the README's figures). */

export const card = 'rounded-2xl border border-border/70 bg-card shadow-xs'
export const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export type Row = { model: string; short: string; surplus: number; openrouter: number; ramp: number | null; diff: number }

export const routers = [
    { key: 'surplus', label: 'Surplus' },
    { key: 'openrouter', label: 'OpenRouter' },
    { key: 'ramp', label: 'Router by Ramp' },
] as const
export type RouterKey = (typeof routers)[number]['key']

const r = (model: string, short: string, surplus: number, openrouter: number, ramp: number | null, diff: number): Row => ({ model, short, surplus, openrouter, ramp, diff })

export const rows: Row[] = [
    r('claude-opus-5.5', 'Opus 5.5', 2.41, 4.99, 4.76, 52),
    r('claude-sonnet-5.5', 'Sonnet 5.5', 1.18, 2.51, 2.37, 53),
    r('gemini-4-carbon', 'Gemini 4', 0.23, 2.92, 2.82, 92),
    r('kimi-k3', 'Kimi K3', 0.07, 1.58, 5.49, 96),
    r('glm-5.3', 'GLM 5.3', 0.001, 1.92, 2.55, 99.9),
    r('glm-5.3-flash', 'GLM Flash', 0.006, 0.17, 0.21, 97),
    r('deepseek-v4.1-flash', 'DeepSeek', 0.006, 0.23, 0.41, 98),
    r('mimo-v2.6-pro', 'MiMo Pro', 0.19, 0.11, null, -78),
]

export const money = (v: number | null) => (v == null ? 'not listed' : v < 0.01 ? `$${v.toFixed(3)}` : `$${v.toFixed(2)}`)
export const against = (diff: number) => (diff >= 99.5 ? 'over 99% less' : diff >= 0 ? `${diff}% less` : `${Math.abs(diff)}% more`)
export const priciest = (row: Row) => Math.max(row.surplus, row.openrouter, row.ramp ?? 0)
/** Surplus lost the row when another router charged less. */
export const surplusLost = (row: Row) => row.surplus > Math.min(row.openrouter, row.ramp ?? Infinity)
