import { ArrowUpRight, Minus, Plus } from "lucide-react";

import { Button } from "@/components/panelo-ui/ui/button";
import { BenchChart } from "@/components/panelo-ui/blocks/charts/bench-chart";
import { tools } from "@/components/panelo-ui/blocks/elements/one/data";
import { commandGroups } from "@/components/panelo-ui/blocks/elements/two/data";
import { GitHubStars, InstallBox, ThemeToggle } from "@/components/site/controls";

/* The page: a dark hero with the receipt in view, then one section per command,
   laid out title-left, content-right, in plain greys with plus red as the only accent. */

const facts = [
  { value: "0 of 80", label: "Surplus requests failed" },
  { value: "79 of 80", label: "Surplus answers passed their check" },
  { value: "7 of 8", label: "models at least half the price of OpenRouter" },
  { value: "1.5 to 2.5x", label: "slower to the first token on most models" },
];

type Note = { good: boolean; title: string; body: React.ReactNode };

const benchNotes: Note[] = [
  { good: true, title: "Surplus answered every request", body: "and was at least half the price on seven of eight models." },
  { good: false, title: "It was not the cheapest on every model.", body: "On mimo-v2.6-pro, OpenRouter cost less, because most of its input came from cache." },
  { good: false, title: "It was slower to start.", body: "First token took 1.2 to 4.6 seconds on Surplus against 0.6 to 6.8 on OpenRouter, by model." },
  { good: false, title: "One Surplus answer was wrong", body: "(a long-context lookup on the cheapest model). One miss in 80 is not a pattern." },
];

const careful: Note[] = [
  { good: true, title: "A spend cap.", body: <><Mono>PLUS_SPEND_CAP=0.50</Mono> stops ask, compare and bench once the day&apos;s spending reaches it.</> },
  { good: true, title: "It never hangs.", body: "A silent connection is dropped after a set wait, and a cut-off answer says so." },
  { good: true, title: "It retries only when safe:", body: "before any of the answer has printed, at most twice." },
  { good: true, title: "Refusals are shown in Surplus's own words,", body: "not as a bare error code." },
];

const limits: Note[] = [
  { good: false, title: "Your key is stored as plain text", body: "in a file in your home folder, not in the system keychain." },
  { good: false, title: "It cannot prove which model answered.", body: "Neither can Surplus yet. The bench checks the answer is right." },
  { good: false, title: "The spend cap counts only what plus itself spends,", body: "not tools you start with it." },
  { good: false, title: "It needs Node.", body: "There is no single-file binary yet." },
  { good: false, title: "It is unofficial.", body: "Not made or endorsed by Surplus Intelligence." },
];

const costViews = [
  { cmd: "plus ask", what: "A receipt as each answer finishes: model, seller, time to first token, tokens, what you paid and what list price would have been." },
  { cmd: "plus logs", what: "The same for every request on your key, from any tool plus started: when, model, status, tokens out, paid, list, first byte." },
  { cmd: "plus savings", what: "What you saved, model by model, and what the same tokens would have cost at OpenRouter's listed price." },
  { cmd: "plus compare", what: "One question, several models at once: time, cost, list price and saving side by side." },
];

const allCommands = commandGroups.flatMap((g) => g.items);

function Mono({ children }: { children: React.ReactNode }) {
  return <code className="bg-muted px-1.5 py-0.5 font-mono text-[0.85em] whitespace-nowrap text-foreground">{children}</code>;
}

function Notes({ items }: { items: Note[] }) {
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border">
      {items.map((n) => (
        <li key={n.title} className="flex gap-3 py-3.5 text-[15px] leading-relaxed text-muted-foreground">
          <span
            className={
              n.good
                ? "mt-1 grid size-5 shrink-0 place-items-center bg-muted text-foreground ring-1 ring-border"
                : "mt-1 grid size-5 shrink-0 place-items-center bg-tone-blue-bg text-tone-blue-fg ring-1 ring-tone-blue-border"
            }
            aria-label={n.good ? "In its favour" : "Against it"}
          >
            {n.good ? <Plus className="size-3" strokeWidth={3} /> : <Minus className="size-3" strokeWidth={3} />}
          </span>
          <span>
            <strong className="font-semibold text-foreground">{n.title}</strong> {n.body}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** A section: mono label and title on the left, content on the right (one column on phones). */
function Section({ id, label, title, text, band, children }: { id: string; label: string; title: string; text: React.ReactNode; band?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`border-t border-border ${band ? "bg-band" : ""}`}>
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[minmax(20rem,1.2fr)_3fr] lg:gap-12">
        <div className="flex flex-col gap-3">
          <p className="text-xs font-semibold tracking-[0.25em] text-muted-foreground uppercase">{label}</p>
          <h2 id={`${id}-title`} className="text-[1.9rem] leading-[1.02] font-medium tracking-[-0.045em] text-balance sm:text-[2.25rem]">
            {title}
          </h2>
          <p className="max-w-[33em] text-[15px] leading-relaxed text-muted-foreground">{text}</p>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

function Receipt() {
  return (
    <figure aria-label="Example: plus ask, with its receipt" className="overflow-hidden bg-code text-code-fg ring-1 ring-white/15">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <span className="size-2.5 bg-white/20" />
        <span className="size-2.5 bg-white/20" />
        <span className="size-2.5 bg-white/20" />
        <span className="ml-2 font-mono text-xs text-code-muted">plus ask</span>
      </div>
      <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-6 whitespace-pre-wrap sm:text-[13px]">
        <span className="text-red">$</span> plus ask &quot;What is a spend cap?&quot; -m auto{"\n"}
        A spend cap is a preset limit on how much can be spent, after which further spending is blocked.{"\n"}
        <span className="text-code-muted">
          · auto -&gt; glm-5.3-flash via mistral{"\n"}· first token 2.6 s · total 2.7 s · 312 tokens{"\n"}· cost $0.0000050 · list $0.00016,{" "}
        </span>
        <span className="bg-[rgb(12_132_75/0.28)] px-1 font-semibold text-[oklch(0.86_0.15_152)]">saved 97%</span>
        {"\n"}
        <span className="text-code-muted">· spent today $0.0000050 of $0.0500</span>
      </pre>
    </figure>
  );
}

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
        <nav className="mx-auto flex h-14 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
          <a href="#top" className="group flex items-center gap-2.5 text-lg font-semibold tracking-tight" aria-label="plus, home">
            <span className="grid size-7 place-items-center rounded-md bg-red text-red-ink transition-[background-color,transform] duration-150 group-hover:bg-red-deep group-active:scale-95">
              <Plus className="size-4" strokeWidth={3.25} aria-hidden />
            </span>
            plus
          </a>
          <div className="ml-auto hidden items-center font-mono text-[13px] text-muted-foreground md:flex">
            {[
              ["#claude", "claude"],
              ["#ask", "ask"],
              ["#bench", "bench"],
              ["#commands", "commands"],
              ["#limits", "limits"],
            ].map(([href, label]) => (
              <a key={href} href={href} className="px-3 py-2 transition-[color] duration-150 hover:text-foreground">
                {label}
              </a>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1.5 md:ml-3">
            <GitHubStars />
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <main id="top">
        {/* Hero: dark in both themes, the receipt in view. */}
        <section className="on-dark bg-hero text-hero-fg">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-20 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
            <div className="flex min-w-0 flex-col gap-6">
              <p className="w-fit border border-white/20 px-2.5 py-1 text-xs font-semibold tracking-[0.25em] text-hero-fg uppercase">Unofficial · open source · MIT</p>
              <h1 className="text-[clamp(2.6rem,6.6vw,4rem)] leading-[0.95] font-medium tracking-[-0.055em]">
                <span className="block xl:whitespace-nowrap">Run your agent on Surplus.</span>
                <span className="block text-red">See what it cost.</span>
              </h1>
              <p className="max-w-[33em] text-[17px] leading-relaxed text-hero-body">
                <strong className="font-semibold text-hero-fg">plus</strong> runs Claude Code, Codex and other coding tools on{" "}
                <a href="https://www.surplusintelligence.ai" className="text-hero-fg underline decoration-hero-faint underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-red">
                  Surplus Intelligence
                </a>
                , a marketplace for spare AI capacity. <code className="font-mono text-[0.9em] text-hero-fg">plus ask</code> prints a receipt after each answer: what you paid, and what list price would have been.
              </p>
              <InstallBox />
              <p className="text-sm text-hero-faint">
                Needs Node 18 or newer. It installs two small files you can{" "}
                <a href="https://github.com/adamtpang/plus/tree/main/cli" className="text-hero-fg underline decoration-hero-faint underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-red">
                  read first
                </a>
                . The tool sends no telemetry. An independent project, not made or endorsed by Surplus Intelligence.
              </p>
            </div>
            <div className="min-w-0">
              <Receipt />
            </div>
          </div>
        </section>

        {/* Four numbers from the bench, on hairlines. */}
        <section aria-label="The bench in four numbers" className="border-b border-border bg-band">
          <dl className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-px lg:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="flex flex-col gap-2 bg-band px-4 py-7 sm:px-6 sm:py-9">
                <dt className="order-2 text-[13px] leading-snug text-muted-foreground">{f.label}</dt>
                <dd className="order-1 text-4xl font-medium tracking-[-0.045em] tabular-nums sm:text-5xl">{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Section
          id="claude"
          label="Launchers"
          title="The agent you already use, on Surplus."
          text="plus sets the tool's own settings and starts it. It checks your key first, so a bad key stops with a clear message instead of an error from inside the tool. Nothing is written to any config file."
        >
          <ol className="border-t border-border">
            {tools.map((t) => (
              <li key={t.id} className="grid gap-1 border-b border-border py-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
                <code className="font-mono text-sm font-medium text-foreground">{t.command}</code>
                <span className="text-[15px] leading-relaxed text-muted-foreground">
                  {t.description}{" "}
                  <span className="font-mono text-xs whitespace-nowrap text-muted-foreground/80">{t.ranOn ? `ran for real, ${t.ranOn}` : "generic"}</span>
                </span>
              </li>
            ))}
          </ol>
        </Section>

        <Section
          id="ask"
          label="Receipts"
          title="What each request cost, against list price."
          text={<>A receipt prints as a <Mono>plus ask</Mono> answer finishes. Tools that plus starts print nothing extra, so their costs are read afterwards from your key&apos;s request log.</>}
        >
          <ol className="border-t border-border">
            {costViews.map((c) => (
              <li key={c.cmd} className="grid gap-1 border-b border-border py-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
                <code className="font-mono text-sm font-medium text-foreground">{c.cmd}</code>
                <span className="max-w-[40em] text-[15px] leading-relaxed text-muted-foreground">{c.what}</span>
              </li>
            ))}
          </ol>
        </Section>

        <Section
          id="bench"
          label="Bench"
          title="Measured, not claimed."
          text={<>The same prompts through Surplus, OpenRouter and Router by Ramp, every answer checked, every charge reported. One real run, 24 November 2026.</>}
        >
          <div className="grid gap-8 xl:grid-cols-[1.6fr_1fr]">
            <BenchChart />
            <div className="flex flex-col gap-4">
              <Notes items={benchNotes} />
              <p className="text-sm leading-relaxed text-muted-foreground">
                Ten requests per model per router, one machine, one day. Prices on Surplus move with its market, and Ramp is shown at its list price.{" "}
                <strong className="font-semibold text-foreground">Run it yourself before quoting it:</strong> <Mono>plus bench --live -m shortlist</Mono>
              </p>
            </div>
          </div>
        </Section>

        <Section
          id="commands"
          band
          label="All commands"
          title="Small enough to read in one sitting."
          text="One JavaScript file, no dependencies, 76 tests that run on Windows, Mac and Linux."
        >
          <ol className="border-t border-border">
            {allCommands.map((c, i) => (
              <li key={c.id} className="grid grid-cols-[2.25rem_1fr] gap-x-3 border-b border-border py-3 sm:grid-cols-[2.25rem_14rem_1fr] sm:gap-x-6">
                <span className="font-mono text-xs leading-6 text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <code className="font-mono text-sm leading-6 font-medium">{c.command}</code>
                <span className="col-start-2 text-[15px] leading-6 text-muted-foreground sm:col-start-3">{c.sublabel}</span>
              </li>
            ))}
          </ol>
        </Section>

        {/* Getting started, in one block. */}
        <section aria-labelledby="start-title" className="on-dark bg-hero text-hero-fg">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(20rem,1.2fr)_3fr] lg:gap-12">
            <div className="flex flex-col gap-3">
              <p className="text-xs font-semibold tracking-[0.25em] text-hero-faint uppercase">Getting started</p>
              <h2 id="start-title" className="text-[1.9rem] leading-[1.02] font-medium tracking-[-0.045em] sm:text-[2.25rem]">
                Four lines.
              </h2>
            </div>
            <pre className="min-w-0 overflow-x-auto p-0 font-mono text-[13px] leading-7">
              <span className="text-hero-faint"># Mac and Linux</span>
              {"\n"}curl -fsSL https://raw.githubusercontent.com/adamtpang/plus/main/cli/install.sh | sh{"\n\n"}
              <span className="text-hero-faint"># Windows (PowerShell)</span>
              {"\n"}irm https://raw.githubusercontent.com/adamtpang/plus/main/cli/install.ps1 | iex{"\n\n"}
              <span className="text-hero-faint"># then</span>
              {"\n"}plus signup        <span className="text-hero-faint"># or plus login, with a key you already have</span>
              {"\n"}plus doctor
              {"\n"}plus ask &quot;What is a spend cap?&quot;
            </pre>
          </div>
        </section>

        <Section id="limits" label="Said plainly" title="What it does not do." text="A tool that handles your key and your money should tell you where it stops.">
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h3 className="mb-3 text-[15px] font-semibold">Careful with money</h3>
              <Notes items={careful} />
            </div>
            <div>
              <h3 className="mb-3 text-[15px] font-semibold">Honest limits</h3>
              <Notes items={limits} />
            </div>
          </div>
        </Section>

        <section className="on-dark bg-red text-red-ink">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-16 sm:px-6 sm:py-20">
            <h2 className="text-[clamp(2.3rem,6vw,4.2rem)] leading-[0.95] font-bold tracking-[-0.04em] text-balance">Read it, run it, change it.</h2>
            <p className="max-w-[40em] text-lg leading-relaxed text-red-ink/90">
              MIT licence. The idea of a one-line installer and of launching other tools is borrowed from OpenRouter&apos;s Ori; none of its code is used. A feature-by-feature comparison is in the repository.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 rounded-none bg-red-ink px-6 text-base font-semibold text-red hover:bg-red-ink/90">
                <a href="https://github.com/adamtpang/plus">
                  View on GitHub
                  <ArrowUpRight aria-hidden />
                </a>
              </Button>
              <Button asChild size="lg" variant="ghost" className="h-12 rounded-none px-6 text-base font-semibold text-red-ink ring-1 ring-red-ink/50 hover:bg-red-ink/10 hover:text-red-ink">
                <a href="https://github.com/adamtpang/plus/blob/main/PARITY.md">plus and Ori, side by side</a>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:px-6 md:flex-row md:items-start md:justify-between">
          <p className="max-w-[46em] leading-relaxed">
            plus is an independent open-source project. It is not affiliated with Surplus Intelligence, OpenRouter or Ramp. This page counts visits with PostHog. The tool itself sends nothing anywhere except Surplus.
          </p>
          <p className="flex shrink-0 gap-4 font-mono text-[13px]">
            <a className="hover:text-foreground" href="https://github.com/adamtpang/plus">GitHub</a>
            <a className="hover:text-foreground" href="https://github.com/adamtpang/plus/blob/main/LICENSE">MIT</a>
            <a className="hover:text-foreground" href="https://github.com/adamtpang/plus/blob/main/SECURITY.md">Security</a>
          </p>
        </div>
      </footer>
    </>
  );
}
