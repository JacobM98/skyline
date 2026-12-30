/* What one word means in the sentence it's in (Jacob, 25 Dec 2026), asked for by assets/words.js when a reader taps "Meaning".
   Runs on Supabase as the Edge Function "meaning", with "Verify JWT" off, because readers needn't be signed in. This file is the
   master copy: after changing it, deploy it again in Supabase. The tables it needs are in supabase/word-meanings.sql.
   Its one secret, ANTHROPIC_API_KEY, is set in Supabase under Edge Functions → Secrets, never here.

   POST {src: "article/<slug>" or "poem/<slug>", word, before, after}, where before and after are the few letters either side.
   Answers {meaning}, or {error}, and then the page shows the dictionary's meanings instead.
   The page may add dict: [[file, word, group, meaning], ...], saying where in our copy of the Simple English Wiktionary ("s" in the
   files of assets/dictionary/) the word's meanings are, then the same with "b" added for the full Wiktionary's, the backup. Then the AI also picks the one that fits (Jacob, 29 Dec 2026), and the answer is {meaning, pick}, where pick is a
   place in that list, or null if none fits. Like the passage, those meanings are read from our own site, never from the request.

   The words sent to the AI are always taken from our own page, never from the request, so nobody can use this to ask it
   anything else. Each answer is kept, and there's a limit on new ones each day. */
import Anthropic from "npm:@anthropic-ai/sdk@1.25.0";

const SITE = Deno.env.get("SITE_URL") ?? "https://strivium.app";
const DB = Deno.env.get("SUPABASE_URL")!;
const DAILY = 300; // new meanings a day, for everyone together: at most about 5 US cents
const VERSION = "5"; // change this with RULES, so that meanings given under the old rules are asked for again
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
const PICKING = `

Under the passage are a dictionary's meanings of the word, numbered. Add a third line.
Dictionary: the number of the one that says what the word means in this sentence, or 0 if none does.
- A meaning fits when it is the sense the writer is using, even if it is put more generally, is for another form of the word, or gives a different example.
- If more than one fits, choose the one in the plainest modern words. Never choose one that is stiff, old-fashioned or harder to understand than the word itself.
- A meaning does not fit if it is a special sense from a trade, a science or grammar that the writer is not using, if it only explains the word by itself, or if it is true of the word elsewhere but not here. When the word is used as an image, the plain meaning behind the image does not fit unless it still makes sense in the sentence.
- Check it against your own Meaning line: a reader who sees both must find that they agree. If none passes, answer 0.`;
/* shown to the AI as if already asked and answered: without them it hedges and explains (25 Dec 2026).
   Passage, point, meaning, the dictionary's meanings and the number of the right one */
const EXAMPLES: [string, string, string, string[], number][] = [
  ["She was a kind mistress, and [[suffered]] the village children to play in her orchard on Sundays.", "she was kind enough to let the children play there", "allowed", ["(verb) If you suffer, you feel pain or sadness.", "(verb) If something suffers, it becomes worse.", "(verb) If you suffer something to happen, you let it happen."], 3],
  ["Critics replied that the sample was small and the finding far from [[robust]].", "the finding could not be relied on", "reliable", ["(adjective) If someone is robust, they are strong and healthy.", "(adjective) If an idea or a system is robust, it is unlikely to fail or be proved wrong.", "(adjective) A robust wine has a strong taste."], 2],
  ["We left the car by the church and [[walked]] the last mile to the sea.", "they covered the last mile on foot", "went on foot", ["(verb) When you walk, you move forward on your feet.", "(verb) If you walk a dog, you take it out for exercise.", "(noun) A walk is a path made for walking."], 1],
  ["My aunt, who had nursed three husbands, had the patience of [[Job]].", "her aunt was as patient as the man in the Bible who bore every disaster", "a man in the Bible who stayed faithful through terrible suffering, known for his patience", ["(noun) A job is the work that a person is paid to do.", "(noun) A job is a piece of work that needs doing."], 0],
  ["The islanders were always [[jealous]] of their old rights.", "they guarded their rights and would not let anyone take them", "fiercely protective", ["(adjective) If you are jealous, you want what someone else has.", "(adjective) A jealous person is afraid that someone they love likes another person more.", "(adjective) If you are jealous of something you own, you guard it carefully."], 3],
  ["All that night the [[knife]] of the wind was at our backs.", "the wind was so cold that it seemed to cut them", "sharp, cutting cold", ["(noun) A knife is a tool with a sharp edge, used for cutting.", "(verb) If you knife someone, you stab them with a knife."], 0],
  ["If you [[like]], we can go by the river.", "they can take the river way if the other person would enjoy that", "would enjoy that", ["(preposition) If one thing is like another, they are nearly the same.", "(verb) If you like to do something, you enjoy it or want to do it.", "(verb) If you like someone, you think they are nice."], 2],
  ["The minister was a person of great [[parts]], though he seldom troubled to use them.", "the minister was very able but lazy", "abilities", ["(noun) A part is one piece of something bigger.", "(noun) An actor's part is the person they play.", "(noun) A section of a book or play", "(noun) The line where the hair is divided", "(noun) Ability or talent, usually in the plural", "(verb) To leave the company of"], 5],
  ["The old wall [[provided]] shelter for the sheep all winter.", "the sheep had shelter because of the wall", "gave", ["(verb) If you provide for someone, you give them the money and food they need.", "(verb) When you provide something, you make it available.", "(verb) To make a living"], 2],
  ["He told them of the fire in the same flat [[key]] in which he might have ordered tea.", "he spoke of the fire with no more feeling than if he were ordering tea", "tone of voice", ["(noun) A key is a piece of metal that opens a lock.", "(noun) In music, a key is a set of notes based on one note.", "(noun) A button on a keyboard", "(noun) The general pitch or tone of a person's voice", "(noun) A guide to the symbols on a map"], 4],
  ["The garden was her [[province]], and no one else dared to touch it.", "she alone was in charge of the garden", "area of responsibility", ["(noun) A province is a part of a country with its own government.", "(noun) An area under the jurisdiction of an archbishop", "(noun) An administrative subdivision of certain states, wherein a governor holds sway"], 0],
];
const numbered = (dict: string[]) => dict.length ? "\nDictionary:\n" + dict.map((d, i) => `${i + 1}. ${d}`).join("\n") : "";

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
/* the dictionary's meanings that the page points to, or none of them if any can't be read */
type Ref = [string, string, number, number, "b"?];
const PARTS: Record<string, string> = { n: "noun", v: "verb", a: "adjective", r: "adverb", p: "preposition", c: "conjunction", o: "pronoun", i: "exclamation" };
const isRefs = (x: unknown): x is Ref[] =>
  Array.isArray(x) && x.length <= 60 && new Set(x.map((r) => r?.[0])).size <= 6 &&
  x.every((r) => Array.isArray(r) && (r.length === 4 || r.length === 5 && r[4] === "b") && /^[a-z0]{1,3}$/.test(r[0]) && typeof r[1] === "string" && Number.isInteger(r[2]) && Number.isInteger(r[3]) && r[3] >= 0);
// deno-lint-ignore no-explicit-any
const files = new Map<string, Promise<any>>();
function file(name: string) {
  let f = files.get(name);
  if (!f) {
    if (files.size > 100) files.clear();
    files.set(name, f = get(`/assets/dictionary/${name}.json`).then((r) => r.json()));
    f.catch(() => files.delete(name));
  }
  return f;
}
async function dictionary(refs: Ref[]): Promise<string[]> {
  try {
    return await Promise.all(refs.map(async ([name, word, g, m, set]) => {
      const words = (await file(name))[set ?? "s"], group = Object.hasOwn(words, word) ? words[word][g] : null, text = group?.[3 + m]; // [part, how common, name, ...meanings]
      if (typeof text !== "string") throw new Error("no such meaning: " + word);
      return PARTS[group[0]] ? `(${PARTS[group[0]]}) ${text}` : text;
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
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
async function ask(piece: Piece, passage: string, dict: string[]): Promise<{ meaning: string; pick: number | null }> {
  const m = await client.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 1500,
    output_config: { effort: "medium" },
    system: dict.length ? RULES.replace("exactly two lines", "exactly three lines") + PICKING : RULES,
    messages: [
      ...EXAMPLES.flatMap(([p, point, a, d, n]) => [
        { role: "user" as const, content: "Passage: " + p + (dict.length ? numbered(d) : "") },
        { role: "assistant" as const, content: `Point: ${point}\nMeaning: ${a}` + (dict.length ? `\nDictionary: ${n}` : "") },
      ]),
      { role: "user", content: `Title: ${piece.title}\nBy: ${piece.by}\nPassage: ${passage}${numbered(dict)}` },
    ],
  });
  console.log(`tokens: ${m.usage.input_tokens} in, ${m.usage.output_tokens} out, ${m.stop_reason}`); // for working out the cost
  const answer = m.content.map((b) => b.type === "text" ? b.text : "").join("");
  const said = (/^Meaning:(.*)$/m.exec(answer)?.[1] ?? "").trim().replace(/^["“]([^"“”]*)["”]$/, "$1").replace(/\.$/, "");
  if (m.stop_reason !== "end_turn" || !said || said.length > 240) throw new Error("no usable answer: " + m.stop_reason);
  const n = Number(/^Dictionary:\s*(\d+)/m.exec(answer)?.[1] ?? 0);
  return { meaning: said, pick: n >= 1 && n <= dict.length ? n - 1 : null };
}

/* The plain dictionary comes first and the fuller one only fills its gaps: offered both at once, the AI often took the fuller one's
   stiffer wording (30 Dec 2026). Both are asked together, so that the reader doesn't wait twice. */
async function both(piece: Piece, passage: string, dict: string[], more: string[]) {
  if (!dict.length || !more.length) return ask(piece, passage, dict.length ? dict : more);
  const spare = ask(piece, passage, more).catch(() => null), first = await ask(piece, passage, dict);
  if (first.pick !== null) return first;
  const pick = (await spare)?.pick ?? null;
  return { meaning: first.meaning, pick: pick === null ? null : dict.length + pick };
}

const OURS = /^(https:\/\/(www\.)?strivium\.app|http:\/\/localhost:\d+)$/;
Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") ?? "";
  const headers = { "Content-Type": "application/json", "Access-Control-Allow-Origin": OURS.test(origin) ? origin : SITE, "Access-Control-Allow-Headers": "content-type", "Access-Control-Max-Age": "86400", Vary: "Origin" };
  const say = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return say(405, { error: "POST only" });
  const { src, word, before, after, dict = [] } = await req.json().catch(() => null) ?? {};
  if (![src, word, before, after].every((x) => typeof x === "string") || !/^(article|poem)\/[a-z0-9-]{1,100}$/.test(src) ||
    !/\p{L}/u.test(word) || word.length > 45 || before.length > 80 || after.length > 80 || !isRefs(dict)) return say(400, { error: "bad request" });
  try {
    const [piece, options] = await Promise.all([pieceAt(src), dictionary(dict)]), spot = find(piece.text, before, word, after);
    if (!spot) return say(404, { error: "not in the text" });
    const { from, to } = spot, text = piece.text, first = dict.filter((r) => !r[4]).length;
    const near = [text.slice(Math.max(0, from - 60), from), text.slice(from, to), text.slice(to, to + 60)];
    const sum = await crypto.subtle.digest("SHA-256", new TextEncoder().encode([VERSION, src, ...near, ...(options.length ? [JSON.stringify(options)] : [])].join("|")));
    const key = [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, "0")).join("");

    const kept = await db("word_meanings?select=meaning,pick&key=eq." + key);
    if (!kept.ok) throw new Error("reading saved meanings: " + kept.status);
    const [row] = await kept.json();
    if (row) return say(200, row);

    const take = await db("rpc/take_lookup", { method: "POST", body: JSON.stringify({ most: DAILY }) });
    if (!take.ok) throw new Error("counting: " + take.status);
    if (await take.json() !== true) return say(429, { error: "daily limit reached" });

    const passage = text.slice(Math.max(0, from - 900), from) + "[[" + near[1] + "]]" + text.slice(to, to + 900);
    const { meaning, pick } = await both(piece, passage, options.slice(0, first), options.slice(first));
    const put = await db("word_meanings", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates" }, body: JSON.stringify({ key, src, word: near[1], passage, meaning, pick }) });
    if (!put.ok) console.error("saving a meaning: " + put.status);
    return say(200, { meaning, pick });
  } catch (e) {
    if (e instanceof Gone) return say(404, { error: "no such piece" });
    console.error(e);
    return say(502, { error: "no meaning just now" });
  }
});
