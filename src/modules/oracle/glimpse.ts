import { z } from "zod";
import { one, pool } from "../../db/pool.js";
import { conflict, notFound } from "../../lib/errors.js";
import type { Lang } from "../../lib/i18n.js";
import { generateJson } from "../ai/llm.js";
import { makesGuarantee, screenQuestion } from "../safety/safety.js";
import { ORACLE_LANGUAGE, ORACLE_RULES } from "./generation.js";
import type { OracleGlimpse } from "./contracts.js";
import { getLocalContext, LOCAL_CONTEXT_INSTRUCTIONS } from "./localContext.js";

const Door = z
  .object({
    title: z.string().trim().min(2).max(90),
    perspective: z.string().trim().min(5).max(350),
    tradeoff: z.string().trim().min(5).max(240),
    experiment: z.string().trim().min(5).max(300),
  })
  .strict();
const Output = z
  .object({
    reflection: z.string().trim().min(10).max(500),
    question: z.string().trim().min(5).max(200),
    deepTeaser: z.string().trim().min(5).max(180).optional(),
    doors: z.tuple([Door, Door]),
  })
  .strict();
const doorSchema = {
  type: "object",
  additionalProperties: false,
  required: Object.keys(Door.shape),
  properties: Object.fromEntries(
    Object.keys(Door.shape).map((k) => [k, { type: "string" }]),
  ),
};

/** A clearly attributed, usable editorial fallback. Never presented as personal AI insight. */
export function editorialGlimpse(language: Lang, love: boolean): OracleGlimpse {
  const zh = language.startsWith("zh");
  const traditional = language === "zh-Hant";
  const values = !zh
    ? {
        reflection:
          "Keep your question in view. Separate what you have observed from what you still need to find out; these two paths are prompts for exploring it.",
        question: "Which small step would give you useful new information?",
        doors: [
          {
            title: love ? "Make room to listen" : "Learn a little more",
            perspective: love
              ? "A conversation might help you see what matters to both of you."
              : "One missing fact might make this choice easier.",
            tradeoff: "You might need to wait for an answer.",
            experiment: love
              ? "Jot down one thing you’d like to ask when you both have time."
              : "Try writing down one thing you don’t know yet and who you could ask.",
          },
          {
            title: love ? "Name your own needs" : "Try a smaller version",
            perspective: love
              ? "It might help to put what you need into words first."
              : "A quick trial might tell you whether the idea is worth more time.",
            tradeoff:
              "Think of it as a first clue.",
            experiment: love
              ? "Write one sentence beginning: I would feel more comfortable if…"
              : "Pick one thing you can try in ten minutes for free, then see what you learn.",
          },
        ],
      }
    : traditional
      ? {
          reflection:
            "帶著你的問題，先分清已觀察到的事實與仍待了解的部分。這兩條路提供不同的探索角度。",
          question: "哪個小行動，能讓你得到一點新的資訊？",
          doors: [
            {
              title: love ? "留一點空間傾聽" : "先多了解一點",
              perspective: love
                ? "找個兩個人都想聊的時候，也許能更懂彼此在意什麼。"
                : "有時多知道一件事，就比較好選了。",
              tradeoff: "答案可能得等一下。",
              experiment: love
                ? "先寫下一個你想問的問題，等兩人都有空再聊。"
                : "先寫下你還想知道的一件事，再想想可以問誰。",
            },
            {
              title: love ? "說清自己的需要" : "先試一小步",
              perspective: love
                ? "先想想你想要什麼，又有哪些事你希望對方尊重。"
                : "可以先試一點點，看看這個想法值不值得再花時間。",
              tradeoff: "先把它當作一個線索就好。",
              experiment: love
                ? "補完這句話：如果能夠……，我會感到更自在。"
                : "挑一件十分鐘內能做、也不用花錢的事試試。",
            },
          ],
        }
      : {
          reflection:
            "带着你的问题，先分清已观察到的事实与仍待了解的部分。这两条路提供不同的探索角度。",
          question: "哪个小行动，能让你得到一点新的信息？",
          doors: [
            {
              title: love ? "留一点空间倾听" : "先多了解一点",
              perspective: love
                ? "找个两个人都想聊的时候，也许能更懂彼此在意什么。"
                : "有时多知道一件事，就更好选了。",
              tradeoff: "答案可能得等一等。",
              experiment: love
                ? "先写下一个你想问的问题，等两个人都有空再聊。"
                : "先写下你还想知道的一件事，再想想可以问谁。",
            },
            {
              title: love ? "说清自己的需要" : "先试一小步",
              perspective: love
                ? "先想想你想要什么，又有哪些事你希望对方尊重。"
                : "可以先试一点点，看看这个想法值不值得再花时间。",
              tradeoff: "先把它当作一个线索就好。",
              experiment: love
                ? "补完这句话：如果能够……，我会感到更自在。"
                : "挑一件十分钟内能做、也不用花钱的事试试。",
            },
          ],
        };
  return {
    ...values,
    language,
    doors: values.doors.map((d, i) => ({
      ...d,
      id: i ? "b" : "a",
    })) as OracleGlimpse["doors"],
    aiGenerated: false,
    generator: "editorial",
  };
}

const flights = new Map<string, Promise<any>>();
/** Access is checked by the route. One cached glimpse per cast; no payment or reroll. */
export function createGlimpse(row: any, language: Lang): Promise<any> {
  if (row.glimpse_json) return Promise.resolve({ row, unavailable: false });
  const flight = flights.get(row.id);
  if (flight) return flight;
  // Leave pool capacity for auth, model settings, paid delivery and ordinary requests.
  if (flights.size >= 3)
    return Promise.reject(
      conflict(
        "glimpse_busy",
        "The guide is busy. Try your reflection again in a moment.",
      ),
    );
  const next = generate(row, language).finally(() => flights.delete(row.id));
  flights.set(row.id, next);
  return next;
}
async function generate(original: any, language: Lang) {
  const c = await pool.connect();
  let locked = false;
  try {
    locked = (
      await c.query("SELECT pg_try_advisory_lock(hashtext($1)) AS locked", [
        `glimpse:${original.id}`,
      ])
    ).rows[0].locked;
    if (!locked)
      throw conflict(
        "glimpse_in_progress",
        "Your reflection is being prepared. Try again in a moment.",
      );
    const row = await one(
      c,
      "SELECT * FROM oracle_casts WHERE id=$1 AND (expires_at IS NULL OR expires_at>now())",
      [original.id],
    );
    if (!row) throw notFound("Reading not found or expired.");
    if (row.glimpse_json) return { row, unavailable: false };
    let glimpse: OracleGlimpse;
    const localContext = await getLocalContext(
      [row.question, row.context ?? ""],
      language,
    );
    const cafe = localContext?.cafe;
    const fallback = () => ({
      ...editorialGlimpse(language, row.topic === "love"),
      ...(cafe ? { cafe } : {}),
    });
    try {
      const result = await generateJson("intake", {
        system:
          ORACLE_RULES +
          `
Create a FREE short personal reflection, one sharp teaser for the deeper reading, and TWO EXPLORABLE PATHS.
Do NOT merely restate or summarize what the user already wrote. Instead, use the supplied hexagram as a symbolic mirror to name the HIDDEN TENSION or unspoken tradeoff sitting underneath their dilemma (tentatively — use phrasing like "perhaps the harder part isn't X, it's Y"; never assert unstated emotions or facts, and the user can disagree).
Write in crisp, human, high-clarity sentences with zero clichés or therapy-speak. Skip abstract phrases such as “explore a possibility” or “take a small reversible action” in the reply itself.
- reflection: 1-2 incisive sentences that make the user pause and feel genuinely seen.
- question: one specific, pause-worthy mirror question they haven't asked themselves yet (never generic like "what matters most to you?").
- deepTeaser: one intriguing 10-18 word sentence hinting at what the moving lines / transformed hexagram (or core hexagram pattern) reveal in the full deep reading — specific to their situation, never hype or fear-mongering.
- doors: two meaningfully different approaches with short plain-language titles, perspective + tradeoff as two natural sentences without labels, and experiment as one friendly, safe action they can try in under ten minutes (one action, never a checklist).
Do not give verdicts, factual predictions, pressure, or tell users to buy, invest, break up, resign or make irreversible decisions. Keep the whole answer under 200 English words or 400 Chinese characters. No markdown.\n` +
          LOCAL_CONTEXT_INSTRUCTIONS +
          "\nThis reflection is saved and may be read later. If you mention a weather forecast, give the local date and time it is for.\n" +
          ORACLE_LANGUAGE[language],
        messages: [
          {
            role: "user",
            content: JSON.stringify({
              topic: row.topic,
              question: row.question,
              context: row.context,
              cast: row.basis_json,
              localContext,
            }),
          },
        ],
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["reflection", "question", "deepTeaser", "doors"],
          properties: {
            reflection: { type: "string" },
            question: { type: "string" },
            deepTeaser: { type: "string" },
            doors: {
              type: "array",
              minItems: 2,
              maxItems: 2,
              items: doorSchema,
            },
          },
        },
        maxTokens: 1800,
        validate: (value) => Output.parse(value),
      });
      if (!result)
        return {
          row: {
            ...row,
            glimpse_json: fallback(),
          },
          unavailable: true,
        };
      const data = Output.parse(result.data);
      if (
        makesGuarantee(JSON.stringify(data)) ||
        !screenQuestion(JSON.stringify(data)).ok
      )
        throw new Error("content_check_failed");
      glimpse = {
        ...data,
        language,
        doors: data.doors.map((d, i) => ({
          ...d,
          id: i ? "b" : "a",
        })) as OracleGlimpse["doors"],
        aiGenerated: true,
        generator: `${result.provider}:${result.model}`,
        ...(cafe ? { cafe } : {}),
      };
    } catch {
      // Keep casting usable; a later explicit retry can request the real AI again.
      const live = await one(
        c,
        "SELECT * FROM oracle_casts WHERE id=$1 AND (expires_at IS NULL OR expires_at>now())",
        [row.id],
      );
      if (!live) throw notFound("Reading not found or expired.");
      return {
        row: {
          ...live,
          glimpse_json: fallback(),
        },
        unavailable: true,
      };
    }
    const updated = await one(
      c,
      "UPDATE oracle_casts SET glimpse_json=$2,updated_at=now() WHERE id=$1 AND (expires_at IS NULL OR expires_at>now()) RETURNING *",
      [row.id, glimpse],
    );
    if (!updated) throw notFound("Reading not found or expired.");
    return { row: updated, unavailable: false };
  } finally {
    try {
      if (locked)
        await c.query("SELECT pg_advisory_unlock(hashtext($1))", [
          `glimpse:${original.id}`,
        ]);
      c.release();
    } catch (error) {
      c.release(error as Error);
      throw error;
    }
  }
}
