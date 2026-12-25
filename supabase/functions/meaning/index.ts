/* What one word means in the sentence it's in (Jacob, 25 Dec 2026), asked for by assets/words.js when a reader taps "Meaning".
   Runs on Supabase as the Edge Function "meaning", with "Verify JWT" off, because readers needn't be signed in. This file is the
   master copy: after changing it, deploy it again in Supabase. The tables it needs are in supabase/word-meanings.sql.
   Its one secret, ANTHROPIC_API_KEY, is set in Supabase under Edge Functions → Secrets, never here.

   POST {src: "article/<slug>" or "poem/<slug>", word, before, after}, where before and after are the few letters either side.
   Answers {meaning}, or {error}, and then the page shows the dictionary's meanings instead.

   The words sent to the AI are always taken from our own page, never from the request, so nobody can use this to ask it
   anything else. Each answer is kept, and there's a limit on new ones each day. */
import Anthropic from "npm:@anthropic-ai/sdk@1.25.0";

const SITE = Deno.env.get("SITE_URL") ?? "https://strivium.app";
const DB = Deno.env.get("SUPABASE_URL")!;
const DAILY = 300; // new meanings a day, for everyone together: at most about 5 US cents
const VERSION = "4"; // change this with RULES, so that meanings given under the old rules are asked for again
const RULES = `You explain one marked word to someone reading an essay or a poem. The word is marked [[like this]] in the passage.
Say what that word means there, in this sentence, not what it can mean elsewhere.

- Your meaning must fit in the word's place: put it there instead of the word and the sentence should still say the same thing. So keep the word's tense and number, and leave out what the words around it already say. In "It is not [[wonderful]] that he fell", the meaning is "surprising", never "not surprising".
- Give the shortest plain meaning: usually 1 to 8 words, never more than 20. Every word you use must be simpler than the one you explain.
- Older writers often use a familiar word in an older sense. Check for that first.
- If it is used as an image or a joke, say what it stands for here.
- If it is the name of a person, place or character, say who or what that is in up to 20 words, and why the writer mentions it if that helps. This may be longer than the word.
- Give one meaning, the most likely one. Never offer a choice, explain your answer or mention other senses.
- An everyday word gets an everyday meaning, just as short. Never swap it for a word that means something a little different: check the sentence still says the same thing, with the small words around it.

Reply with exactly two lines. The first helps you to get it right and is not shown to the reader.
Point: what the writer is saying there, in your own plain words, without using the marked word.
Meaning: the meaning only, with no quotation marks, no full stop and no repetition of the word.`;
/* shown to the AI as if already asked and answered: without them it hedges and explains (25 Dec 2026) */
const EXAMPLES: [string, string, string][] = [
  ["She was a kind mistress, and [[suffered]] the village children to play in her orchard on Sundays.", "she was kind enough to let the children play there", "allowed"],
  ["Critics replied that the sample was small and the finding far from [[robust]].", "the finding could not be relied on", "reliable"],
  ["We left the car by the church and [[walked]] the last mile to the sea.", "they covered the last mile on foot", "went on foot"],
  ["My aunt, who had nursed three husbands, had the patience of [[Job]].", "her aunt was as patient as the man in the Bible who bore every disaster", "a man in the Bible who stayed faithful through terrible suffering, known for his patience"],
  ["The islanders were always [[jealous]] of their old rights.", "they guarded their rights and would not let anyone take them", "fiercely protective"],
  ["All that night the [[knife]] of the wind was at our backs.", "the wind was so cold that it seemed to cut them", "sharp, cutting cold"],
  ["If you [[like]], we can go by the river.", "they can take the river way if the other person would enjoy that", "would enjoy that"],
  ["The minister was a person of great [[parts]], though he seldom troubled to use them.", "the minister was very able but lazy", "abilities"],
];

const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
const secret: string = keys.default ?? Object.values(keys)[0] ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
function db(path: string, init: RequestInit = {}) {
  const headers: Record<string, string> = { apikey: secret, "Content-Type": "application/json", ...init.headers as Record<string, string> };
  if (secret.startsWith("ey")) headers.Authorization = "Bearer " + secret; // the older kind of key
  return fetch(DB + "/rest/v1/" + path, { ...init, headers });
}

/* ---- the piece the word is in ---- */
type Piece = { title: string; by: string; text: string };
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(+dec) : NAMED[name] ?? all);
const strip = (h: string) =>
  decode(h.replace(/<(script|style|svg|button)\b[\s\S]*?<\/\1>/g, "").replace(/<\/?(p|h\d|li|ul|ol|div|figure|figcaption|blockquote|br|hr)\b[^>]*>/g, "\n").replace(/<[^>]+>/g, ""))
    .replace(/[^\S\n]+/g, " ").replace(/ ?\n[\n ]*/g, "\n").trim();

async function get(path: string) {
  const r = await fetch(SITE + path, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Gone();
  return r;
}
class Gone extends Error {}
async function read(type: string, slug: string): Promise<Piece> {
  if (type === "poem") {
    const p = (await (await get("/poems/poems.json")).json()).poems.find((p: { slug: string }) => p.slug === slug);
    if (!p) throw new Gone();
    const verses = p.stanzas.map((s: string[]) => s.map((l) => l.trim()).join("\n")).join("\n");
    return { title: p.title, by: p.poet, text: [p.title, `${p.poet} · ${p.year}`, verses, p.note].join("\n") };
  }
  const h = await (await get(`/articles/${slug}/`)).text();
  const article = /<article>([\s\S]*?)<\/article>/.exec(h)?.[1];
  if (!article) throw new Gone();
  return {
    title: strip(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(article)?.[1] ?? ""),
    by: strip(/<div class="byline"[^>]*>([\s\S]*?)<\/div>/.exec(article)?.[1] ?? "").replace(/^By\s+/, "").slice(0, 200),
    text: strip(article),
  };
}
const pieces = new Map<string, { at: number; piece: Promise<Piece> }>(); // so a reader's next word is quicker
function pieceAt(src: string) {
  const kept = pieces.get(src);
  if (kept && Date.now() - kept.at < 600_000) return kept.piece;
  if (pieces.size > 50) pieces.clear();
  const [type, slug] = src.split("/"), piece = read(type, slug);
  pieces.set(src, { at: Date.now(), piece });
  piece.catch(() => pieces.delete(src));
  return piece;
}
/* where the word is in the text. Spaces are ignored, because the page on screen may break its lines differently */
function find(text: string, before: string, word: string, after: string) {
  const at: number[] = [];
  let run = "";
  for (let i = 0; i < text.length; i++) if (/\S/.test(text[i])) { run += text[i]; at.push(i); }
  const b = before.replace(/\s/g, ""), w = word.replace(/\s/g, ""), whole = b + w + after.replace(/\s/g, "");
  for (let i = run.indexOf(whole); i >= 0; i = run.indexOf(whole, i + 1)) {
    const from = at[i + b.length], to = at[i + b.length + w.length - 1] + 1;
    /* with little either side to go by, "art" could otherwise be found inside "start" */
    if (text.slice(from, to) === w && !/\p{L}/u.test(text[from - 1] ?? "") && !/\p{L}/u.test(text[to] ?? "")) return { from, to };
  }
  return null;
}

const client = new Anthropic({ timeout: 10_000, maxRetries: 1 });
async function ask(piece: Piece, passage: string) {
  const m = await client.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 1500,
    output_config: { effort: "medium" },
    system: RULES,
    messages: [
      ...EXAMPLES.flatMap(([p, point, a]) => [{ role: "user" as const, content: "Passage: " + p }, { role: "assistant" as const, content: `Point: ${point}\nMeaning: ${a}` }]),
      { role: "user", content: `Title: ${piece.title}\nBy: ${piece.by}\nPassage: ${passage}` },
    ],
  });
  console.log(`tokens: ${m.usage.input_tokens} in, ${m.usage.output_tokens} out, ${m.stop_reason}`); // for working out the cost
  const said = (/^Meaning:(.*)$/m.exec(m.content.map((b) => b.type === "text" ? b.text : "").join(""))?.[1] ?? "").trim().replace(/^["“]([^"“”]*)["”]$/, "$1").replace(/\.$/, "");
  if (m.stop_reason !== "end_turn" || !said || said.length > 240) throw new Error("no usable answer: " + m.stop_reason);
  return said;
}

const OURS = /^(https:\/\/(www\.)?strivium\.app|http:\/\/localhost:\d+)$/;
Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") ?? "";
  const headers = { "Content-Type": "application/json", "Access-Control-Allow-Origin": OURS.test(origin) ? origin : SITE, "Access-Control-Allow-Headers": "content-type", "Access-Control-Max-Age": "86400", Vary: "Origin" };
  const say = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return say(405, { error: "POST only" });
  const { src, word, before, after } = await req.json().catch(() => null) ?? {};
  if (![src, word, before, after].every((x) => typeof x === "string") || !/^(article|poem)\/[a-z0-9-]{1,100}$/.test(src) ||
    !/\p{L}/u.test(word) || word.length > 45 || before.length > 80 || after.length > 80) return say(400, { error: "bad request" });
  try {
    const piece = await pieceAt(src), spot = find(piece.text, before, word, after);
    if (!spot) return say(404, { error: "not in the text" });
    const { from, to } = spot, text = piece.text;
    const near = [text.slice(Math.max(0, from - 60), from), text.slice(from, to), text.slice(to, to + 60)];
    const sum = await crypto.subtle.digest("SHA-256", new TextEncoder().encode([VERSION, src, ...near].join("|")));
    const key = [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, "0")).join("");

    const kept = await db("word_meanings?select=meaning&key=eq." + key);
    if (!kept.ok) throw new Error("reading saved meanings: " + kept.status);
    const [row] = await kept.json();
    if (row) return say(200, { meaning: row.meaning });

    const take = await db("rpc/take_lookup", { method: "POST", body: JSON.stringify({ most: DAILY }) });
    if (!take.ok) throw new Error("counting: " + take.status);
    if (await take.json() !== true) return say(429, { error: "daily limit reached" });

    const passage = text.slice(Math.max(0, from - 300), from) + "[[" + near[1] + "]]" + text.slice(to, to + 300);
    const meaning = await ask(piece, passage);
    const put = await db("word_meanings", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates" }, body: JSON.stringify({ key, src, word: near[1], passage, meaning }) });
    if (!put.ok) console.error("saving a meaning: " + put.status);
    return say(200, { meaning });
  } catch (e) {
    if (e instanceof Gone) return say(404, { error: "no such piece" });
    console.error(e);
    return say(502, { error: "no meaning just now" });
  }
});
