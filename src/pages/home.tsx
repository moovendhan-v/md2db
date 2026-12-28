import { ArrowRight, Pencil } from "lucide-react";
import { type DragEvent, useEffect, useState } from "react";
import { To } from "@/components/bits";
import { Closing, Field, Footer, Hero, InVsCode, MAIN_BUTTON, Nav, type Pain, Pains, Paper, Points, Questions, Section, useDarkPage, type Way, YourAi } from "@/components/front";
import { OpenFile, openFile, OpenGitHub } from "@/components/open";
import { Button } from "@/components/ui/button";
import { type Address, go } from "@/lib/address";
import { kindOfText } from "@/lib/source";
import { draft, keepDraft } from "@/lib/use-db";
import { Demo, Versions } from "@/pages/home-demo";

const START = `Project my_app {
  database_type: 'PostgreSQL'
  Note: 'What this database is for.'
}

Table users {
  id int [pk, increment]
  email varchar(255) [not null, unique, note: 'They sign in with it. @personal']
  Note: 'Why do we have this table? Write it here.'
}
`;
const REPO = "https://github.com/moovendhan-v/md2db";
const VSCODE = "https://marketplace.visualstudio.com/items?itemName=moovendhan-the-cybertechmind.md2db";
const PACKAGE = "https://md2db.cybertechmind.com/md2db.tgz";
const EXAMPLE: Address = { place: { from: "example" }, view: "wiki" };

const PAINS: Pain[] = [
  { pain: "Nobody remembers why this table exists", fix: "The reason stands beside it", detail: "Tables without one are listed. The AI that works in your code can look for the answer, and is told not to make one up.", picture: <Paper><p className="font-mono text-[13px] text-zinc-500">order_items</p><p className="mt-1.5 text-lg leading-snug font-medium">What was bought, with the price of that day.</p><p className="mt-3 border-t border-zinc-200 pt-3 text-zinc-600">Prices change later, and an old order must not.</p></Paper> },
  { pain: "The diagram is two years old", fix: "One command after each migration", detail: "It reads the structure of your database and writes the file. What people wrote stays, and no row is ever read.", picture: <pre className="overflow-hidden rounded-lg bg-zinc-900 p-4 font-mono text-[13px] leading-6 whitespace-pre-wrap">{"npm run migrate\nmd2db sync docs/database.dbml\n\n"}<span className="text-emerald-400">+ paid_at timestamptz</span>{"\n"}<span className="text-red-400">- status text</span></pre> },
  { pain: "The migration stopped halfway", fix: "It tells you before you run it", detail: "A value that is needed now, a type that is smaller, a column that is gone. Each with the reason why it can go wrong.", picture: <Paper><p className="font-medium">customers: email must be unique now</p><p className="mt-1 text-zinc-600">Two rows with the same value stop the change.</p><p className="mt-3 border-t border-zinc-200 pt-3 font-medium">order_items: varchar(200) becomes varchar(80)</p><p className="mt-1 text-zinc-600">Values that are too large for it stop the change.</p></Paper> },
  { pain: "Personal data in the logs", fix: "Everyone knows what is private", detail: "Marked in every table and listed in one place, for people and for AI. Columns that nobody marked are guessed from their name.", picture: <ul className="grid gap-2 font-mono text-sm">{[["users.email", "personal"], ["addresses.line1", "personal"], ["users.password_hash", "secret"]].map(([c, k]) => <li key={c} className="flex justify-between gap-3 rounded-lg bg-zinc-950 px-4 py-3"><span>{c}</span><span className={k === "secret" ? "text-red-300" : "text-amber-300"}>{k}</span></li>)}</ul> },
];
const WAYS: Way[] = [
  { name: "MCP", about: "A server on your computer that only reads. It knows the reasons, how to join two tables, and what must not be logged. In Claude Code:", code: `claude mcp add md2db -- npx -y ${PACKAGE} mcp` },
  { name: "UTCP", about: "The same tools for agents that call them directly. This adds them to your project:", code: `npx -y ${PACKAGE} utcp init` },
  { name: "Terminal", about: "What changed since main, and what it can break. Good for a pull request, too:", code: `npx ${PACKAGE} changes main` },
];
const FEATURES: [string, string][] = [
  ["DBML, SQL or Markdown", "Open the file you have. Or let it be written from PostgreSQL, MySQL and MariaDB."],
  ["Relations in words", "“An order can have many payments”, beside the diagram that shows them all."],
  ["A link to everything", "Every table, version and comparison has its own address."],
  ["Events", "Who says order.paid, and who listens. It shows when nobody does."],
  ["Settings", "What each environment variable is for. Only names, and never a value."],
  ["Private repositories", "Open them in Md2Magic after you sign in with GitHub."],
];
const FAQ: [string, string][] = [
  ["Is it free?", "Yes. md2db is open source under the MIT licence, and there is nothing to buy."],
  ["Where does my file go?", "Nowhere. It is read in your browser. A file on GitHub is read from there, and there is no server of ours that keeps anything."],
  ["Does it look into my database?", "The website never does. The command asks your database for its structure, from your computer, and never reads a row."],
  ["We have no file yet. What now?", "Let the command write it from your database, or start from the CREATE TABLE statements in your migrations."],
  ["Does it know what will break in my code?", "It compares two versions of the database. It does not know your code or your rows, so it tells you where to look."],
  ["Is it part of dbdiagram.io?", "No. md2db reads the same language, DBML, with its open source parser. It is an independent project."],
];

export function Home({ wrong }: { wrong?: boolean }) {
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string>();
  const old = draft();
  useDarkPage();
  useEffect(() => {
    document.title = "md2db · Know why every table is there";
    // Text that is pasted anywhere on the page, but not into the field.
    const paste = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData("text") ?? "";
      if (/^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName) || !/\n/.test(text.trim())) return;
      const kind = kindOfText(text);
      if (keepDraft({ name: `schema.${kind}`, kind, text })) go({ place: { from: "draft" }, view: "wiki" });
    };
    addEventListener("paste", paste);
    return () => removeEventListener("paste", paste);
  }, []);
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) void openFile(f).then(setError); };
  const write = () => { keepDraft({ name: "schema.dbml", kind: "dbml", text: START }); go({ place: { from: "draft" }, view: "edit" }); };
  return (
    <div className={`min-h-dvh bg-zinc-950 text-base text-zinc-50 selection:bg-emerald-300 selection:text-zinc-950 ${over ? "outline-4 -outline-offset-8 outline-db outline-dashed" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.relatedTarget) setOver(false); }} onDrop={drop}>
      <Nav name="md2db" github={REPO} links={[["#versions", "Versions"], ["#ai", "Your AI"], ["#vscode", "VS Code"], ["/docs", "Documentation"]]}><To to={EXAMPLE} className="flex h-10 items-center rounded-lg border border-zinc-800 px-4 text-sm font-medium outline-none hover:bg-zinc-900 focus-visible:ring-3 focus-visible:ring-zinc-50">Example</To></Nav>
      <main>
        <Hero title="Know why every table is there" text="Open the file that describes your database. You get the reason for each table, a diagram, and what every commit changed.">
          <div className="space-y-3">
            {wrong && <p role="alert" className="text-sm text-destructive">This address is not one of a .dbml, .sql or .md file on GitHub.</p>}
            <OpenGitHub />
            <div className="flex flex-wrap items-center gap-2"><OpenFile /><Button variant="outline" className="h-11 px-4" onClick={write}><Pencil /> Write a new one</Button>{old && <Button variant="ghost" className="h-11 px-4" onClick={() => go({ place: { from: "draft" }, view: "wiki" })}>Go on with {old.name.split("/").at(-1)}</Button>}</div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </div>
        </Hero>
        <Demo />
        <Pains title="A database is easy to read. Its reasons are not." items={PAINS} />
        <Field id="versions" title="Every commit is a version" text="See who changed what, and why. What can break a database that is in use comes first."><Versions /></Field>
        <Section id="ai" title="Your AI knows it too" text="An assistant that guesses what a column means writes wrong queries. Give it the reasons."><YourAi ask="Can I delete a customer?" answer={<><p>Not while they have orders. Each order belongs to one customer, and it must stay as it was.</p><p className="mt-3">Remove the <code className="font-mono text-sm text-emerald-300">email</code> instead. It is the only personal data in <code className="font-mono text-sm text-emerald-300">customers</code>.</p><p className="mt-5 border-t border-zinc-800 pt-4 text-sm text-zinc-400">Looked at: table, private_data</p></>} ways={WAYS} /></Section>
        <Section id="features" title="One file, and all of this" text="Nothing to install and nobody to ask for access. The file stays in your repository."><Points items={FEATURES} /></Section>
        <Section id="vscode" title="Beside the file you write" text="The extension shows the same pages in VS Code, with the versions of your local Git."><InVsCode url={VSCODE} alt="The diagram of a database in VS Code, beside its DBML file" points={["Follows while you type", "Also shows what is not committed yet", "Nothing is uploaded"]} /></Section>
        <Questions items={FAQ} />
        <Closing title="Start with the file you have"><To to={EXAMPLE} className={MAIN_BUTTON}>See the example <ArrowRight className="size-4" /></To></Closing>
      </main>
      <Footer name="md2db" links={[["/docs", "Documentation"], ["/llms.txt", "For AI"], [VSCODE, "VS Code"], [REPO, "GitHub"]]} />
    </div>
  );
}
