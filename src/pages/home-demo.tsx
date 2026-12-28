import { ArrowRight, BookOpen, EyeOff, Network, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Counts, KeyIcon, Sign } from "@/components/bits";
import { Still } from "@/components/diagram";
import { Editor, FIELD_BUTTON, Stage, useNear } from "@/components/front";
import { go } from "@/lib/address";
import { diff } from "@/lib/diff";
import { EXAMPLE_VERSIONS } from "@/lib/example";
import { refsOf, sentence } from "@/lib/explain";
import { privateIn } from "@/lib/privacy";
import { risks } from "@/lib/risk";
import type { Problem, Schema } from "@/lib/schema";
import { read } from "@/lib/source";
import { keepDraft, usePast } from "@/lib/use-db";
import { ChangeRow } from "@/pages/changes";

export const DEMO = `Table customers {
  id int [pk]
  email text [unique, classification: 'personal']
  Note: 'Everyone who bought something, also
    without an account.'
}

Table orders {
  id int [pk]
  customer_id int [not null, ref: > customers.id]
  total_cents int [not null, note: 'Saved, so that
    an invoice never changes.']
  paid_at timestamptz [note: 'Empty until it is paid.']
  Note: 'One purchase. After it is paid, nothing
    in it changes.'
}

Table order_items {
  id int [pk]
  order_id int [not null, ref: > orders.id]
  product varchar(80) [not null]
  price_cents int [not null, note: 'A copy. Prices
    change, and old orders must not.']
  Note: 'What was bought, with the price of that day.'
}
`.replace(/\n    (?=\S)/g, " ");
/** The version before, to compare with. */
export const DEMO_BEFORE = DEMO.replace("email text [unique, ", "email text [").replace(/  paid_at .*\n/, "  status text\n").replace("varchar(80)", "varchar(200)");
const TABS = [{ id: "why", name: "Why", icon: BookOpen }, { id: "diagram", name: "Diagram", icon: Network }, { id: "breaks", name: "What breaks", icon: TriangleAlert }, { id: "private", name: "Private data", icon: EyeOff }];

function Why({ schema }: { schema: Schema }) {
  const [at, setAt] = useState("orders");
  const t = schema.tables.find((x) => x.id === at) ?? schema.tables[0];
  if (!t) return <p className="p-6 text-muted-foreground">There is no table yet.</p>;
  const { out, in: into } = refsOf(schema, t.id);
  const keys = new Set(out.flatMap((r) => r.from.columns));
  return (
    <div className="p-5 sm:p-7">
      <div role="group" aria-label="Tables" className="flex flex-wrap gap-1.5">{schema.tables.map((x) => <button key={x.id} type="button" aria-pressed={x === t} onClick={() => setAt(x.id)} className={`h-9 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring ${x === t ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground"}`}>{x.name}</button>)}</div>
      <h3 className="mt-6 font-display text-2xl font-bold tracking-tight">{t.name}</h3>
      <p className={`mt-2 max-w-[60ch] text-lg leading-snug ${t.note ? "" : "text-muted-foreground"}`}>{t.note ?? "Nobody has written down yet why it is there."}</p>
      <ul className="mt-5 divide-y border-y text-sm">{t.columns.map((c) => <li key={c.name} className="grid gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[13rem_1fr]"><span className="flex items-center gap-2 font-mono text-[13px]"><span className="w-4">{(c.pk || keys.has(c.name)) && <KeyIcon pk={c.pk} />}</span>{c.name} <span className="text-muted-foreground">{c.type}</span></span><span className="text-muted-foreground max-sm:pl-6">{c.note}</span></li>)}</ul>
      <ul className="mt-4 space-y-1 text-sm">{[...out.map((r) => [r, "out"] as const), ...into.map((r) => [r, "in"] as const)].map(([r, d]) => <li key={r.id + d}>{sentence(schema, r, d)}</li>)}</ul>
    </div>
  );
}
function Breaks({ was, is }: { was: Schema; is: Schema }) {
  const [d, risk] = useMemo(() => [diff(was, is), risks(was, is)], [was, is]);
  return (
    <div className="space-y-5 p-5 text-sm sm:p-7">
      <h3 className="font-display text-2xl font-bold tracking-tight">{risk.length ? `${risk.length} ${risk.length === 1 ? "thing needs" : "things need"} care` : "Nothing here can break"}</h3>
      {risk.length > 0 && <ul className="space-y-3">{risk.map((r, i) => <li key={i} className="flex gap-3"><TriangleAlert className="mt-0.5 size-4 shrink-0 text-changed" /><span><span className="font-medium">{r.table && !r.what.startsWith("Table ") ? `${r.table}: ` : ""}{r.what}.</span> <span className="text-muted-foreground">{r.why}</span></span></li>)}</ul>}
      <div className="space-y-4 border-t pt-5">{d.tables.map((t) => <div key={t.id}><p className="flex items-center gap-2 font-medium"><Sign kind={t.kind} /> {t.id}</p>{t.changes.length > 0 && <ul className="mt-1.5 ml-5 space-y-1.5">{t.changes.map((c, i) => <ChangeRow key={i} c={c} />)}</ul>}</div>)}</div>
    </div>
  );
}
function Private({ schema }: { schema: Schema }) {
  const found = privateIn(schema);
  return (
    <div className="p-5 sm:p-7">
      <h3 className="font-display text-2xl font-bold tracking-tight">{found.length === 1 ? "1 column is private" : `${found.length} columns are private`}</h3>
      <p className="mt-2 max-w-[60ch] text-muted-foreground">Your AI sees this list before it writes logs or exports. Add a column such as <code className="font-mono text-sm text-foreground">phone text</code> or <code className="font-mono text-sm text-foreground">password_hash text</code> and look again.</p>
      <ul className="mt-5 divide-y border-y text-sm">{found.map(({ table, column, is }) => <li key={`${table.id}.${column.name}`} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3"><code className="font-mono text-[13px]">{table.id}.{column.name}</code><span className={is.care === "secret" ? "text-removed" : "text-changed"}>{is.label}{!is.said && <span className="text-muted-foreground"> (its name says so)</span>}</span></li>)}</ul>
    </div>
  );
}

export function Demo() {
  const [text, setText] = useState(DEMO);
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [schema, setSchema] = useState<Schema>();
  const [was, setWas] = useState<Schema>();
  const [problem, setProblem] = useState<Problem>();
  const first = useRef(true);
  useEffect(() => void read(DEMO_BEFORE, "dbml").then((r) => setWas(r.schema)), []);
  useEffect(() => {
    let old = false;
    const t = setTimeout(() => void read(text, "dbml").then((r) => { if (old) return; if (r.schema) setSchema(r.schema); setProblem(r.problems?.[0]); }), first.current ? 0 : 250);
    first.current = false;
    return () => { old = true; clearTimeout(t); };
  }, [text]);
  const open = () => { if (keepDraft({ name: "shop.dbml", kind: "dbml", text })) go({ place: { from: "draft" }, view: "wiki" }); };
  const tab = TABS[active].id;
  return (
    <Stage tabs={TABS} active={active} onTab={setActive} auto={auto} onAuto={setAuto}>
      <div className="grid gap-5 lg:h-[36rem] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-6">
        <Editor file="shop.dbml" start={DEMO} text={text} onText={(t) => { setAuto(false); setText(t); }} problem={problem} />
        <div role="region" aria-label={TABS[active].name} onPointerDown={() => setAuto(false)} className="min-w-0 overflow-auto rounded-xl bg-background text-foreground max-lg:h-[30rem]">
          {schema && (tab === "why" ? <Why schema={schema} /> : tab === "diagram" ? <div className="sm:p-4"><Still schema={schema} /></div> : tab === "breaks" ? was && <Breaks was={was} is={schema} /> : <Private schema={schema} />)}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><p>Change the text. What is beside it follows.</p><button type="button" onClick={open} className={FIELD_BUTTON}>Open all of it <ArrowRight className="size-4" /></button></div>
    </Stage>
  );
}

/** The versions of the example, with what each one changed. */
export function Versions() {
  const [box, near] = useNear<HTMLDivElement>();
  const [at, setAt] = useState(EXAMPLE_VERSIONS[2].id);
  const { data: past } = usePast({ from: "example" }, near ? EXAMPLE_VERSIONS : undefined, 0);
  const steps = useMemo(() => new Map(past?.map((p, i) => [p.version.id, i ? { d: diff(past[i - 1].schema, p.schema), risk: risks(past[i - 1].schema, p.schema) } : undefined])), [past]);
  const v = EXAMPLE_VERSIONS.find((x) => x.id === at)!;
  const step = steps.get(at);
  return (
    <div ref={box} className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-6">
      <ul aria-label="Versions" className="space-y-1">{EXAMPLE_VERSIONS.slice(0, 7).map((x) => <li key={x.id}><button type="button" aria-pressed={x.id === at} onClick={() => setAt(x.id)} className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-white ${x.id === at ? "bg-white text-zinc-950" : "hover:bg-white/10"}`}><span><span className="block font-medium">{x.title}</span><span className={`block text-sm ${x.id === at ? "text-zinc-600" : "text-white/90"}`}>{x.author}, version {x.number}</span></span></button></li>)}</ul>
      <div className="min-w-0 overflow-auto rounded-xl bg-background p-5 text-sm text-foreground sm:p-7 lg:h-[31rem]" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-3"><h3 className="font-display text-2xl font-bold tracking-tight">{v.title}</h3>{step && <Counts count={step.d.count} />}</div>
        <p className="mt-2 max-w-[60ch] text-base text-muted-foreground">{v.text}</p>
        {step && step.risk.length > 0 && <ul className="mt-5 space-y-2.5">{step.risk.map((r, i) => <li key={i} className="flex gap-3"><TriangleAlert className="mt-0.5 size-4 shrink-0 text-changed" /><span><span className="font-medium">{r.table && !r.what.startsWith("Table ") ? `${r.table}: ` : ""}{r.what}.</span> <span className="text-muted-foreground">{r.why}</span></span></li>)}</ul>}
        {step && <div className="mt-5 space-y-4 border-t pt-5">{step.d.tables.map((t) => <div key={t.id}><p className="flex items-center gap-2 font-medium"><Sign kind={t.kind} /> {t.id} <span className="font-normal text-muted-foreground">{t.kind === "added" ? "is new" : t.kind === "removed" ? "is gone" : ""}</span></p>{t.changes.length > 0 && <ul className="mt-1.5 ml-5 space-y-1.5">{t.changes.map((c, i) => <ChangeRow key={i} c={c} />)}</ul>}</div>)}{step.d.other.length > 0 && <ul className="space-y-1.5">{step.d.other.map((c, i) => <ChangeRow key={i} c={c} />)}</ul>}</div>}
      </div>
    </div>
  );
}
