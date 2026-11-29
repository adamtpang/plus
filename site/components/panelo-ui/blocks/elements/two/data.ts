import {
    ChartNoAxesColumn,
    Coins,
    CreditCard,
    FileClock,
    Gauge,
    KeyRound,
    MessageSquareText,
    PiggyBank,
    RefreshCw,
    Scale,
    Sparkles,
    Stethoscope,
    SquareTerminal,
    Tag,
    Terminal,
    UserPlus,
    type LucideIcon,
} from 'lucide-react'

/* Every plus command, for Panelo's command palette. Picking one copies it. */

export interface CommandItem {
    id: string
    /** What gets copied. */
    command: string
    sublabel: string
    icon: LucideIcon
}

export interface CommandGroup {
    id: string
    label: string
    items: CommandItem[]
}

export const commandGroups: CommandGroup[] = [
    {
        id: 'code',
        label: 'Code',
        items: [
            { id: 'home', command: 'plus', sublabel: 'The home screen: pick Auto or a tier, then code', icon: Terminal },
            { id: 'code', command: 'plus code [auto|low|mid|high]', sublabel: "plus's own coding agent, with a receipt every turn", icon: SquareTerminal },
        ],
    },
    {
        id: 'ask',
        label: 'Ask and measure',
        items: [
            { id: 'ask', command: 'plus ask "..."', sublabel: 'An answer, then its receipt', icon: MessageSquareText },
            { id: 'auto', command: 'plus ask -m auto "..."', sublabel: 'A cheap open-weight model, named on the receipt', icon: Sparkles },
            { id: 'compare', command: 'plus compare "..."', sublabel: 'One question, several models, side by side', icon: Scale },
            { id: 'bench', command: 'plus bench', sublabel: 'Three routers, the same prompts', icon: ChartNoAxesColumn },
        ],
    },
    {
        id: 'look',
        label: 'Look up',
        items: [
            { id: 'models', command: 'plus models', sublabel: 'Live price next to a quality score', icon: Gauge },
            { id: 'price', command: 'plus price <model>', sublabel: 'The cheapest live sellers for a model', icon: Tag },
            { id: 'savings', command: 'plus savings', sublabel: 'What you saved, model by model', icon: PiggyBank },
            { id: 'balance', command: 'plus balance', sublabel: 'Credit left, and saved so far', icon: Coins },
            { id: 'logs', command: 'plus logs', sublabel: 'Recent requests: cost and wait', icon: FileClock },
        ],
    },
    {
        id: 'account',
        label: 'Account and setup',
        items: [
            { id: 'signup', command: 'plus signup', sublabel: 'Make a Surplus account, in the terminal', icon: UserPlus },
            { id: 'login', command: 'plus login', sublabel: 'Save a key you already have', icon: KeyRound },
            { id: 'topup', command: 'plus topup 10', sublabel: 'Add credit by card, then wait for it', icon: CreditCard },
            { id: 'doctor', command: 'plus doctor', sublabel: 'Check your setup, one thing at a time', icon: Stethoscope },
            { id: 'update', command: 'plus update', sublabel: 'Install the latest version', icon: RefreshCw },
        ],
    },
]

export const commandCount = commandGroups.reduce((n, g) => n + g.items.length, 0)
