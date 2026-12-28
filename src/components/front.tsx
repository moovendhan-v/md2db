import { Check, Copy, type LucideIcon, Pause, Play, Plus, RotateCcw } from "lucide-react";
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { setDark } from "@/components/theme";

/* The parts of a front page in the look of Md2Magic. md2db and md2api have the same file. */

/** The page's width and side space. */
export const WIDE = "mx-auto max-w-7xl px-4 sm:px-8";
export const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-zinc-50";
const BIG = `inline-flex h-12 shrink-0 items-center gap-2 rounded-lg px-6 text-base font-medium transition-colors ${FOCUS}`;
export const MAIN_BUTTON = `${BIG} bg-zinc-50 text-zinc-950 hover:bg-zinc-200`;
export const SIDE_BUTTON = `${BIG} border border-zinc-800 text-zinc-50 hover:bg-zinc-900`;
export const FIELD_BUTTON = `flex h-11 items-center gap-2 rounded-lg bg-zinc-950 px-5 font-medium outline-none hover:bg-zinc-800 focus-visible:ring-3 focus-visible:ring-white`;

export const Title = ({ children, className = "" }: { children: ReactNode; className?: string }) => <h2 className={`font-display text-3xl font-extrabold tracking-tight text-balance sm:text-5xl ${className}`}>{children}</h2>;
/** What a part says on the left, and why it matters on the right. */
export const Intro = ({ title, text, soft = "text-zinc-400" }: { title: string; text: ReactNode; soft?: string }) => <div className="mb-10 grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-12"><Title>{title}</Title><p className={`text-lg leading-relaxed ${soft}`}>{text}</p></div>;
export const Section = ({ id, title, text, children }: { id?: string; title: string; text: ReactNode; children: ReactNode }) => <section id={id} className={`${WIDE} scroll-mt-4 pt-20 sm:pt-28`}><Intro title={title} text={text} />{children}</section>;
/** The same on the colour of the app. */
export const Field = ({ id, title, text, children }: { id?: string; title: string; text: ReactNode; children: ReactNode }) => <section id={id} className="mt-20 scroll-mt-4 bg-field text-white sm:mt-28"><div className={`${WIDE} py-14 sm:py-20`}><Intro title={title} text={text} soft="" />{children}</div></section>;

/** This page is always dark. The other pages have the look that the reader chose. */
export function useDarkPage() {
  useLayoutEffect(() => {
    setDark(true, false);
    return () => { let light = false; try { light = localStorage.getItem("theme") === "light"; } catch { /* Dark, as always. */ } setDark(!light, false); };
  }, []);
}
/** True once the element is close to the visible part of the page. */
export function useNear<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !ref.current) return;
    const watch = new IntersectionObserver((seen) => seen.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "500px" });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [near]);
  return [ref, near] as const;
}

const Name = ({ name }: { name: string }) => <span className="flex items-center gap-2.5 text-zinc-50"><img src="/logo.svg" alt="" className="size-7" /><span className="font-display text-[17px] font-extrabold tracking-tight">{name}</span></span>;
export function Nav({ name, links, github, children }: { name: string; links: [string, string][]; github: string; children: ReactNode }) {
  return (
    <nav aria-label="Main" className="absolute inset-x-0 top-0 z-30">
      <div className={`${WIDE} flex h-14 items-center gap-2 sm:h-16`}>
        <a href="/" aria-label={`${name} home`} className={`rounded-md ${FOCUS}`}><Name name={name} /></a>
        <div className="ml-6 flex gap-6 text-sm text-zinc-400 max-lg:hidden">{links.map(([href, text]) => <a key={href} href={href} className={`rounded hover:text-zinc-50 ${FOCUS}`}>{text}</a>)}</div>
        <div className="flex-1" />
        <a href={github} className={`flex h-10 items-center rounded-lg px-3 text-sm text-zinc-400 hover:text-zinc-50 ${FOCUS}`}>GitHub</a>
        {children}
      </div>
    </nav>
  );
}
export const Hero = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <section className={`${WIDE} grid gap-6 pt-24 pb-10 sm:pt-32 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end lg:gap-12 lg:pb-14`}>
    <h1 className="font-display text-[clamp(2.4rem,5.6vw,4.6rem)] leading-[1.03] font-extrabold tracking-[-0.022em] text-balance">{title}</h1>
    <div><p className="text-lg leading-relaxed text-zinc-400">{text}</p><div className="mt-6">{children}</div></div>
  </section>
);

const SHOWN = 5200;
export interface Tab { id: string; name: string; icon: LucideIcon }
/** Tabs on a field of colour. They follow each other until someone chooses or changes something. */
export function Stage({ tabs, active, onTab, auto, onAuto, children }: { tabs: Tab[]; active: number; onTab: (i: number) => void; auto: boolean; onAuto: (on: boolean) => void; children: ReactNode }) {
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) onAuto(false);
    const watch = new IntersectionObserver((e) => setSeen(e.at(-1)!.isIntersecting), { rootMargin: "-20% 0px" });
    if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
    // Once, for the whole visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const running = auto && seen && !held;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => onTab((active + 1) % tabs.length), SHOWN);
    return () => clearTimeout(timer);
  });
  return (
    <div ref={box} id="demo" className="scroll-mt-4">
      <div className={`${WIDE} flex items-center gap-2`}>
        <div role="group" aria-label="What to show" className="flex min-w-0 flex-1 gap-1 sm:gap-2">
          {tabs.map((t, i) => (
            <button key={t.id} type="button" aria-pressed={i === active} aria-label={t.name} onClick={() => { onAuto(false); onTab(i); }}
              className={`relative flex h-13 min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-t-xl px-1 font-medium transition-colors duration-300 md:flex-none md:px-5 ${FOCUS} focus-visible:ring-inset ${i === active ? "bg-field text-white max-md:flex-none max-md:px-4" : "bg-zinc-900 text-zinc-400 hover:text-zinc-50"}`}>
              <t.icon className={`size-5 shrink-0 ${i === active ? "max-sm:hidden" : ""}`} strokeWidth={1.75} /> <span className={`whitespace-nowrap ${i === active ? "" : "max-md:hidden"}`}>{t.name}</span>
              {running && i === active && <span aria-hidden className="absolute inset-x-0 top-0 h-1 origin-left bg-white" style={{ animation: `front-filling ${SHOWN}ms linear both` }} />}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => onAuto(!auto)} aria-label={auto ? "Stop switching" : "Switch by itself"} title={auto ? "Stop switching" : "Switch by itself"} className={`grid size-10 shrink-0 place-items-center rounded-full text-zinc-400 hover:text-zinc-50 ${FOCUS}`}>{auto ? <Pause className="size-[18px]" /> : <Play className="size-[18px]" />}</button>
      </div>
      <div className="bg-field text-white" onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}><div className={`${WIDE} py-5 sm:py-8`}>{children}</div></div>
    </div>
  );
}

const WORDS = /('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")(\s*:)?|^(\s*(?:- )?)([$\w/{}.-]+)(:)(?=\s|$)|\b(Table|Project|Ref|Enum|Note|note|ref|pk|not null|unique|default)\b|(\/\/.*|#.*)$/gm;
function Coloured({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(WORDS)) {
    const [all, string, colon, space, name, , word] = m;
    out.push(text.slice(last, m.index));
    if (string) out.push(<span key={m.index} className={colon ? "text-sky-300" : "text-amber-200"}>{string}</span>, colon ?? "");
    else if (name) out.push(space, <span key={m.index} className="text-sky-300">{name}</span>, ":");
    else out.push(<span key={m.index} className={word ? "text-sky-300" : "text-zinc-500"}>{all}</span>);
    last = m.index + all.length;
  }
  return <>{out}{text.slice(last)}{"\n"}</>;
}
/** A text that can be changed, beside what it becomes. */
export function Editor({ file, start, text, onText, problem }: { file: string; start: string; text: string; onText: (text: string) => void; problem?: { line: number; message: string } }) {
  const same = "col-start-1 row-start-1 m-0 px-5 pb-6 font-mono text-base leading-6 whitespace-pre sm:text-[13px] sm:leading-6";
  return (
    <div className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl bg-zinc-950 text-zinc-200 ring-white focus-within:ring-3 max-lg:order-last">
      <div className="flex h-11 shrink-0 items-center justify-between pr-3 pl-5 font-mono text-[13px] text-zinc-400">{file}{text !== start && <button type="button" onClick={() => onText(start)} className="flex h-8 items-center gap-1.5 rounded-md px-2 font-sans outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white"><RotateCcw className="size-3.5" /> Start over</button>}</div>
      <div className="grid h-72 min-h-0 overflow-auto lg:h-auto lg:flex-1">
        <pre aria-hidden className={same}><Coloured text={text} /></pre>
        <textarea aria-label={`${file}, edit it to change what is beside it`} aria-invalid={!!problem} value={text} maxLength={8000} onChange={(e) => onText(e.target.value)} spellCheck={false} autoCapitalize="off" autoComplete="off" className={`${same} resize-none overflow-hidden bg-transparent text-transparent caret-white outline-none selection:bg-white/25`} />
      </div>
      {problem && <p role="alert" className="border-t border-zinc-800 px-5 py-2.5 text-sm text-red-300">Line {problem.line}. {problem.message}</p>}
    </div>
  );
}

export interface Pain { pain: string; fix: string; detail: string; picture: ReactNode }
export const Pains = ({ title, items }: { title: string; items: Pain[] }) => (
  <section id="why" className={`${WIDE} scroll-mt-4 pt-20 sm:pt-28`}>
    <Title className="max-w-4xl">{title}</Title>
    <div className="mt-10 grid gap-3 md:grid-cols-2">
      {items.map((p, i) => {
        const field = i === 0 || i === 3;
        return (
          <article key={p.fix} className={`flex min-w-0 flex-col gap-8 rounded-2xl p-6 sm:p-8 ${field ? "bg-field text-white" : "border border-zinc-800"}`}>
            <div aria-hidden className="grid flex-1 content-center lg:px-8">{p.picture}</div>
            <div><p className={`line-through ${field ? "text-white/90" : "text-zinc-400"}`}>{p.pain}</p><h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-balance">{p.fix}</h3><p className={`mt-2 leading-relaxed ${field ? "" : "text-zinc-400"}`}>{p.detail}</p></div>
          </article>
        );
      })}
    </div>
  </section>
);
/** A white piece of paper in such a picture. */
export const Paper = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`rounded-lg bg-white p-4 text-sm text-zinc-900 ${className}`}>{children}</div>;

export interface Way { name: string; about: string; code: string }
export function Copied({ text, className = "" }: { text: string; className?: string }) {
  const [done, setDone] = useState(false);
  const copy = () => void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); });
  return <button type="button" onClick={copy} className={`flex h-11 items-center gap-2 self-start rounded-lg bg-zinc-50 px-5 font-medium text-zinc-950 hover:bg-zinc-200 ${FOCUS} ${className}`}>{done ? <Check className="size-4" /> : <Copy className="size-4" />} <span aria-live="polite">{done ? "Copied" : "Copy"}</span></button>;
}
/** A question and an answer, and how to get them. */
export function YourAi({ ask, answer, ways }: { ask: string; answer: ReactNode; ways: Way[] }) {
  const [way, setWay] = useState(ways[0]);
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-5 rounded-2xl bg-field p-5 text-white sm:p-8">
        <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-white px-4 py-3 font-medium text-zinc-950">{ask}</p>
        <div className="flex-1 rounded-2xl rounded-bl-md bg-zinc-950 p-5 leading-relaxed">{answer}</div>
      </div>
      <div className="flex min-w-0 flex-col rounded-2xl border border-zinc-800 p-5 sm:p-8">
        <div role="group" aria-label="How to connect" className="flex gap-1 rounded-xl border border-zinc-800 p-1">{ways.map((w) => <button key={w.name} type="button" aria-pressed={w === way} onClick={() => setWay(w)} className={`min-h-10 flex-1 rounded-lg px-3 text-sm font-medium ${FOCUS} ${w === way ? "bg-zinc-50 text-zinc-950" : "text-zinc-400 hover:text-zinc-50"}`}>{w.name}</button>)}</div>
        <p className="mt-5 leading-relaxed text-zinc-400">{way.about}</p>
        <pre className="mt-4 min-h-28 flex-1 rounded-lg bg-zinc-900 p-4 font-mono text-[13px] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap text-zinc-200">{way.code}</pre>
        <Copied key={way.name} text={way.code} className="mt-4" />
      </div>
    </div>
  );
}
export const Points = ({ items }: { items: [string, string][] }) => <dl className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">{items.map(([name, text]) => <div key={name} className="border-t border-zinc-800 py-6"><dt className="text-lg font-semibold">{name}</dt><dd className="mt-1.5 leading-relaxed text-zinc-400">{text}</dd></div>)}</dl>;
export const InVsCode = ({ url, points, alt }: { url: string; points: string[]; alt: string }) => (
  <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
    <img src="/vscode.webp" alt={alt} width={1920} height={1160} loading="lazy" className="h-auto w-full rounded-2xl border border-zinc-800" />
    <div><ul className="divide-y divide-zinc-800 border-y border-zinc-800">{points.map((t) => <li key={t} className="py-4 font-medium">{t}</li>)}</ul><a href={url} className={`${MAIN_BUTTON} mt-6`}>Install in VS Code</a></div>
  </div>
);

/** Opens smoothly in every browser, which <details> does not. */
function Question({ title, text }: { title: string; text: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <h3><button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className={`flex w-full items-center justify-between gap-4 rounded py-5 text-left text-lg font-medium ${FOCUS}`}>{title} <Plus className={`size-5 shrink-0 transition-transform duration-300 motion-reduce:transition-none ${open ? "rotate-45" : "text-zinc-400"}`} /></button></h3>
      <div id={id} inert={!open} className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}><div className="overflow-hidden"><p className="max-w-2xl pb-6 leading-relaxed text-zinc-400">{text}</p></div></div>
    </div>
  );
}
export const Questions = ({ items }: { items: [string, string][] }) => <section id="faq" className={`${WIDE} grid scroll-mt-4 gap-8 pt-20 sm:pt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12`}><h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Good to know</h2><div className="divide-y divide-zinc-800 border-y border-zinc-800">{items.map(([q, a]) => <Question key={q} title={q} text={a} />)}</div></section>;
export const Closing = ({ title, children }: { title: string; children: ReactNode }) => <section className={`${WIDE} flex flex-wrap items-center justify-between gap-6 py-20 sm:py-28`}><Title>{title}</Title>{children}</section>;

const SUITE = ["Md2Magic", "md2docs", "md2slides", "md2arch", "md2db", "md2api"];
export function Footer({ name, links }: { name: string; links: [string, string][] }) {
  const suite = SUITE.filter((s) => s !== name).map((s): [string, string] => [`https://${s.toLowerCase()}.cybertechmind.com`, s]);
  return (
    <footer className="border-t border-zinc-800">
      <div className={`${WIDE} flex flex-wrap items-center justify-between gap-x-12 gap-y-6 py-8 text-sm text-zinc-400`}>
        <div className="space-y-2"><Name name={name} /><p>Built by <a href="https://profile.cybertechmind.com" className="text-zinc-50 underline underline-offset-4">Moovendhan V</a></p></div>
        <div className="space-y-1">{([[name, links], ["Md2Magic apps", suite]] as const).map(([label, some]) => <nav key={label} aria-label={label} className="flex flex-wrap gap-x-6 lg:justify-end">{some.map(([href, text]) => <a key={href} href={href} className={`rounded py-2 hover:text-zinc-50 ${FOCUS}`}>{text}</a>)}</nav>)}</div>
      </div>
    </footer>
  );
}
