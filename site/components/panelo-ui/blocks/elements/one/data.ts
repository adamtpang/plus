/* The coding tools plus can start on Surplus. Adapted from Panelo's agent cards. */

export interface Tool {
    id: string
    command: string
    name: string
    description: string
    /** When the launcher was last run end to end against Surplus, or null if it has not been. */
    ranOn: string | null
}

export const tools: Tool[] = [
    {
        id: 'claude',
        command: 'plus claude',
        name: 'Claude Code',
        description: 'Claude Code, on Surplus. Add --model to pick any model Surplus lists.',
        ranOn: '24 Nov 2026',
    },
    {
        id: 'codex',
        command: 'plus codex',
        name: 'Codex',
        description: 'Codex, pointed at Surplus through its own flags. Your Codex login is left alone.',
        ranOn: '24 Nov 2026',
    },
    {
        id: 'opencode',
        command: 'plus opencode',
        name: 'OpenCode',
        description: 'OpenCode, told which models Surplus has.',
        ranOn: '24 Nov 2026',
    },
    {
        id: 'aider',
        command: 'plus aider',
        name: 'aider',
        description: 'aider, with the OpenAI-style settings it reads.',
        ranOn: '24 Nov 2026',
    },
    {
        id: 'run',
        command: 'plus run <tool>',
        name: 'Anything else',
        description: 'Any tool that reads the standard OpenAI or Anthropic settings.',
        ranOn: null,
    },
    {
        id: 'env',
        command: 'plus run --print-env',
        name: 'Cursor, Kilo, Cline, Roo',
        description: 'The settings by name, never your key, with steps for each editor.',
        ranOn: null,
    },
]
