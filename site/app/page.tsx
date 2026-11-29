import { ArrowUpRight, Minus, Plus } from "lucide-react";

import { Button } from "@/components/panelo-ui/ui/button";
import { BenchChart } from "@/components/panelo-ui/blocks/charts/bench-chart";
import ToolsSection from "@/components/panelo-ui/blocks/elements/one";
import CommandsSection from "@/components/panelo-ui/blocks/elements/two";
import { GitHubStars, InstallBox, ThemeToggle } from "@/components/site/controls";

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

function Mono({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">{children}</code>;
}

function Notes({ items }: { items: Note[] }) {
  return (
    <ul className="flex flex-col divide-y divide-border">
      {items.map((n) => (
        <li key={n.title} className="flex gap-3 py-3.5 text-[15px] leading-relaxed text-muted-foreground">
          <span
            className={
              n.good
                ? "mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-tone-green-bg text-tone-green-fg ring-1 ring-tone-green-border"
                : "mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-tone-blue-bg text-tone-blue-fg ring-1 ring-tone-blue-border"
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

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold tracking-[0.22em] text-red uppercase">{children}</p>;
}

function Mono2({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-red-ink/15 px-1.5 py-0.5 whitespace-nowrap font-mono text-[0.85em] text-red-ink">{children}</code>;
}

function Terminal() {
  return (
    <figure aria-label="Example: plus ask, with its receipt" className="overflow-hidden rounded-2xl bg-code text-code-fg shadow-2xl shadow-black/40 ring-1 ring-white/10">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <span className="size-3 rounded-full bg-white/15" />
        <span className="size-3 rounded-full bg-white/15" />
        <span className="size-3 rounded-full bg-white/15" />
        <span className="ml-2 font-mono text-xs text-code-muted">plus ask</span>
      </div>
      <pre className="overflow-x-auto p-5 font-mono text-[12.5px] leading-6 whitespace-pre-wrap sm:text-[13px]">
        <span className="text-red">$</span> plus ask &quot;What is a spend cap?&quot; -m auto{"\n"}
        A spend cap is a preset limit on how much can be spent, after which further spending is blocked.{"\n"}
        <span className="text-code-muted">
          · auto -&gt; glm-5.3-flash via mistral{"\n"}· first token 2.6 s · total 2.7 s · 312 tokens{"\n"}· cost $0.0000050 · list $0.00016,{" "}
        </span>
        <span className="font-semibold text-[oklch(0.82_0.16_152)]">saved 97%</span>
        {"\n"}
        <span className="text-code-muted">· spent today $0.0000050 of $0.0500</span>
        {"\n\n"}
        <span className="text-red">$</span> plus claude --model claude-opus-5.5{"\n"}
        <span className="text-code-muted">Claude Code, running on Surplus.</span>
      </pre>
    </figure>
  );
}

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <nav className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight" aria-label="plus, home">
            <span className="grid size-8 place-items-center rounded-lg bg-red text-red-ink shadow-md shadow-red/30">
              <Plus className="size-4.5" strokeWidth={3.25} aria-hidden />
            </span>
            plus
          </a>
          <div className="ml-auto hidden items-center gap-1 text-sm text-muted-foreground md:flex">
            {[
              ["#tools", "Tools"],
              ["#bench", "Bench"],
              ["#commands", "Commands"],
              ["#limits", "Limits"],
            ].map(([href, label]) => (
              <a key={href} href={href} className="rounded-md px-3 py-2 transition-colors hover:bg-muted hover:text-foreground">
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
        {/* Hero: the red band. */}
        <section className="relative overflow-hidden bg-red text-red-ink">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
          />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pt-16 pb-20 sm:px-6 sm:pt-24 sm:pb-28 lg:grid-cols-[1.05fr_1fr]">
            <div className="flex min-w-0 flex-col gap-7">
              <p className="text-xs font-semibold tracking-[0.22em] text-red-ink/80 uppercase">Unofficial · open source · MIT</p>
              <h1 className="text-[clamp(2.9rem,8vw,5.6rem)] leading-[0.92] font-bold tracking-[-0.045em] text-balance">
                Run your agent on Surplus. See what it cost.
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-pretty text-red-ink/90">
                <strong className="font-semibold text-red-ink">plus</strong> runs Claude Code, Codex and other coding tools on{" "}
                <a href="https://www.surplusintelligence.ai" className="font-medium underline decoration-red-ink/40 underline-offset-4 hover:decoration-red-ink">
                  Surplus Intelligence
                </a>
                , a marketplace for spare AI capacity. <Mono2>plus ask</Mono2> prints a receipt after each answer: what you paid, and what list price would have been. For the tools it starts, <Mono2>plus logs</Mono2> shows the same for every request.
              </p>
              <InstallBox />
              <p className="text-sm text-red-ink/80">
                Needs Node 18 or newer. It installs two small files you can{" "}
                <a href="https://github.com/adamtpang/plus/tree/main/cli" className="font-medium text-red-ink underline underline-offset-4">
                  read first
                </a>
                . The tool sends no telemetry.
              </p>
            </div>
            <div className="min-w-0">
              <Terminal />
            </div>
          </div>
        </section>

        {/* Four numbers from the bench. */}
        <section aria-label="The bench in four numbers" className="border-b border-border">
          <dl className="mx-auto grid w-full max-w-6xl grid-cols-2 px-4 sm:px-6 lg:grid-cols-4">
            {facts.map((f, i) => (
              <div key={f.label} className={`flex flex-col gap-1.5 border-border py-8 sm:py-10 ${i % 2 === 1 ? "border-l pl-5 sm:pl-8" : ""} ${i === 2 ? "lg:border-l lg:pl-8" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i > 0 && i % 2 === 0 ? "" : ""}`}>
                <dt className="order-2 text-sm leading-snug text-muted-foreground">{f.label}</dt>
                <dd className="order-1 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <ToolsSection />

        <section id="bench" aria-labelledby="bench-heading" className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 sm:pb-28">
          <div className="flex max-w-2xl flex-col gap-3">
            <Eyebrow>Measured, not claimed</Eyebrow>
            <h2 id="bench-heading" className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
              The same ten prompts through three routers.
            </h2>
            <p className="text-base leading-relaxed text-pretty text-muted-foreground">
              <Mono>plus bench</Mono> sends identical prompts through Surplus, OpenRouter and Router by Ramp, checks every answer, and reports what each one actually charged.
            </p>
          </div>
          <div className="mt-12 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
            <BenchChart />
            <div className="flex flex-col gap-4">
              <Notes items={benchNotes} />
              <p className="text-sm leading-relaxed text-muted-foreground">
                Ten requests per model per router, one machine, one day. Prices on Surplus move with its market, and Ramp is shown at its list price.{" "}
                <strong className="font-semibold text-foreground">Run it yourself before quoting it:</strong> <Mono>plus bench --live -m shortlist</Mono>
              </p>
            </div>
          </div>
        </section>

        <CommandsSection />

        <section id="limits" aria-labelledby="limits-heading" className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="flex max-w-2xl flex-col gap-3">
            <Eyebrow>Said plainly</Eyebrow>
            <h2 id="limits-heading" className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
              What it does not do.
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">A tool that handles your key and your money should tell you where it stops.</p>
          </div>
          <div className="mt-12 grid gap-10 md:grid-cols-2">
            <div>
              <h3 className="mb-2 text-[15px] font-semibold">Careful with money</h3>
              <Notes items={careful} />
            </div>
            <div>
              <h3 className="mb-2 text-[15px] font-semibold">Honest limits</h3>
              <Notes items={limits} />
            </div>
          </div>
        </section>

        <section className="bg-red text-red-ink">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-20 sm:px-6 sm:py-24">
            <h2 className="text-[clamp(2.4rem,6vw,4.5rem)] leading-[0.95] font-bold tracking-[-0.04em] text-balance">Read it, run it, change it.</h2>
            <p className="max-w-2xl text-lg leading-relaxed text-red-ink/90">
              MIT licence. The idea of a one-line installer and of launching other tools is borrowed from OpenRouter&apos;s Ori; none of its code is used. A feature-by-feature comparison is in the repository.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 rounded-xl bg-red-ink px-6 text-base font-semibold text-red hover:bg-red-ink/90">
                <a href="https://github.com/adamtpang/plus">
                  View on GitHub
                  <ArrowUpRight aria-hidden />
                </a>
              </Button>
              <Button asChild size="lg" variant="ghost" className="h-12 rounded-xl px-6 text-base font-semibold text-red-ink ring-1 ring-red-ink/40 hover:bg-red-ink/10 hover:text-red-ink">
                <a href="https://github.com/adamtpang/plus/blob/main/PARITY.md">plus and Ori, side by side</a>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:px-6 md:flex-row md:items-start md:justify-between">
          <p className="max-w-2xl leading-relaxed">
            plus is an independent open-source project. It is not affiliated with Surplus Intelligence, OpenRouter or Ramp. This page counts visits with PostHog. The tool itself sends nothing anywhere except Surplus.
          </p>
          <p className="flex shrink-0 gap-4">
            <a className="hover:text-foreground" href="https://github.com/adamtpang/plus">GitHub</a>
            <a className="hover:text-foreground" href="https://github.com/adamtpang/plus/blob/main/LICENSE">MIT</a>
            <a className="hover:text-foreground" href="https://github.com/adamtpang/plus/blob/main/SECURITY.md">Security</a>
          </p>
        </div>
      </footer>
    </>
  );
}
