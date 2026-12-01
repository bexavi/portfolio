import { KB, type Passage } from "@/data/profile";

const STOP = new Set("a an the is are was were do does did you your i me my of to in on for and or with what who where when how have has about can tell".split(" "));

export function tokenize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9+@.\- ]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
}

function scorePassage(questionTokens: string[], passage: Passage) {
  const hay = tokenize(`${passage.keys} ${passage.title} ${passage.say}`);
  const set = new Set(hay);
  let score = 0;
  for (const w of questionTokens) {
    if (set.has(w)) score += 2;
    else if (hay.some((h) => h.startsWith(w) || w.startsWith(h))) score += 1;
  }
  return score;
}

/** Keyword retrieval over the profile passages; returns the best matches. */
export function retrieve(question: string, k = 5): Passage[] {
  const q = tokenize(question);
  const scored = KB.map((p) => ({ p, score: scorePassage(q, p) })).filter((x) => x.score > 0);
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, k).map((x) => x.p);
  return top.length ? top : KB.filter((p) => p.id === "who" || p.id === "looking");
}

const REFUSAL = "I don't have that detail here. Email me at bnkomo984@gmail.com.";

/** A first-person answer built only from the strongest profile passages. */
export function answerFromProfile(question: string): { text: string; sources: Passage[] } {
  const q = tokenize(question);
  const aboutBox = q.some((w) => w === "ask" || w === "chatbot" || w === "bot" || w === "retrieval");
  const docs = KB.filter((p) => aboutBox || p.id !== "meta").map((p) => ({
    p,
    keys: new Set(tokenize(`${p.keys} ${p.title}`)),
    say: new Set(tokenize(p.say)),
  }));
  const df = new Map<string, number>();
  for (const doc of docs) for (const w of new Set([...doc.keys, ...doc.say])) df.set(w, (df.get(w) ?? 0) + 1);
  const n = docs.length;
  const idf = (w: string) => Math.log((n + 1) / ((df.get(w) ?? 0) + 1)) + 1;
  const hits = (terms: Set<string>, w: string) => terms.has(w) || [...terms].some((h) => h.startsWith(w) || w.startsWith(h));
  const scored = docs
    .map((doc) => {
      let score = 0;
      for (const w of q) {
        const inKeys = hits(doc.keys, w);
        const inSay = hits(doc.say, w);
        if (!inKeys && !inSay) continue;
        const exact = doc.keys.has(w) || doc.say.has(w);
        score += (inKeys ? 3 : 1.2) * (exact ? 1 : 0.6) * idf(w);
      }
      return { p: doc.p, keys: doc.keys, say: doc.say, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const top = scored[0]?.score ?? 0;
  if (top < 2) return { text: REFUSAL, sources: [] };
  const rarest = [...q].filter((w) => scored.some((x) => hits(x.keys, w) || hits(x.say, w))).sort((a, b) => idf(b) - idf(a))[0];
  const picked = scored
    .filter((x) => x.score >= top * 0.88 && (!rarest || hits(x.keys, rarest) || hits(x.say, rarest)))
    .slice(0, 4)
    .map((x) => x.p);
  return { text: picked.map((p) => p.say).join(" "), sources: picked };
}
