import { cleanName, type Category } from "./categories";

// Talks to the Gemini REST API directly (no SDK), so new options such as a
// transparent background work without waiting for an SDK update.

const API = "https://generativelanguage.googleapis.com/v1beta/models";

const config = () => ({
  key: process.env.GEMINI_API_KEY?.trim(),
  imageModel: process.env.GEMINI_IMAGE_MODEL?.trim() || "gemini-nano-banana-3",
  textModel: process.env.GEMINI_TEXT_MODEL?.trim() || "gemini-3.5-flash-lite",
  transparent: (process.env.GEMINI_TRANSPARENT ?? "true").trim() !== "false",
  imageSize: process.env.GEMINI_IMAGE_SIZE?.trim() || "2K",
});

export class MissingKeyError extends Error {
  constructor() {
    super("Add your Gemini API key to .env.local (GEMINI_API_KEY=...) and restart the app.");
  }
}

type Part = { text?: string; inlineData?: { mimeType: string; data: string } };

async function generate(model: string, parts: Part[], generationConfig: object) {
  const { key } = config();
  if (!key) throw new MissingKeyError();
  const res = await fetch(`${API}/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig }),
    signal: AbortSignal.timeout(180_000), // never let one photo hold up the queue
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = body?.error?.message || res.statusText;
    throw Object.assign(new Error(`Gemini (${model}): ${msg}`), { status: res.status });
  }
  const out: Part[] = body?.candidates?.[0]?.content?.parts ?? [];
  if (!out.length) {
    const reason = body?.candidates?.[0]?.finishReason || body?.promptFeedback?.blockReason;
    throw new Error(`Gemini returned nothing${reason ? ` (${reason})` : ""}.`);
  }
  return out;
}

const photo = (data: Buffer, mimeType: string): Part => ({
  inlineData: { mimeType, data: data.toString("base64") },
});

/* ---------- 1. Name, category and colour ---------- */

export const NONE = "None of these";

// category is "" when none of the closet's categories fits; suggestion is then a new category name.
export type Tags = { name: string; category: Category; color: string; suggestedCategory?: string };

export async function tagPiece(data: Buffer, mimeType: string, categories: Category[]): Promise<Tags> {
  const { textModel } = config();
  const parts = await generate(
    textModel,
    [
      photo(data, mimeType),
      {
        text:
          "This is a photo of one clothing item from a personal closet (if several are visible, use the most prominent one). " +
          "Return a short, plain catalog name (2–4 words, e.g. 'Navy cable-knit sweater', 'Black wide-leg trouser'), " +
          `its category (one of: ${categories.join(", ")}), and its main colour in one or two words. ` +
          "Basics means plain tees, tanks and sweatshirts. Workout means activewear. Jackets includes coats and blazers. " +
          `Only use a category if the item genuinely belongs there. If none fits (for example a dress when there is no Dresses category), answer "${NONE}" ` +
          "and give a short plural category name that would fit it in 'suggestion' (e.g. 'Dresses', 'Bags', 'Accessories').",
      },
    ],
    {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          category: { type: "STRING", enum: [...categories, NONE] },
          color: { type: "STRING" },
          suggestion: { type: "STRING" },
        },
        required: ["name", "category", "color"],
      },
    },
  );
  const json = JSON.parse(parts.map((p) => p.text ?? "").join(""));
  const fits = categories.includes(json.category);
  const suggestion = cleanName(String(json.suggestion ?? ""));
  return {
    name: String(json.name || "Untitled piece").slice(0, 60),
    category: fits ? json.category : "",
    color: String(json.color || "").slice(0, 30),
    ...(!fits && suggestion && !categories.includes(suggestion) ? { suggestedCategory: suggestion } : {}),
  };
}

/* ---------- 2. The standard front view ---------- */

const CATEGORY_HINTS: Record<string, string> = {
  Blouses: "Lay it flat facing front, collar neat, sleeves relaxed at the sides, buttons aligned.",
  Basics: "Lay it flat facing front, neckline neat, sleeves relaxed at the sides.",
  Sweaters: "Lay it flat facing front, sleeves relaxed at the sides, ribbed cuffs and hem straight.",
  Pants: "Show the full length facing front, legs straight and parallel, waistband at the top.",
  Skirts: "Lay it flat facing front, waistband at the top, hem spread evenly.",
  Shoes: "Show the pair side by side at a three-quarter front angle, like a shoe catalog photo.",
  Workout: "Lay it flat facing front. If the photo shows a set, keep only the main garment.",
  Jackets:
    "Lay it flat facing front with sleeves relaxed at the sides. Unfold it completely so the full front, collar or lapels, pockets and closures are visible.",
};

function frontViewPrompt(category: Category, transparent: boolean) {
  return [
    "Turn this photo into a clean e-commerce product image of the SAME garment.",
    "- Show only the garment. Remove hangers, clips, hooks, hands, people, mannequins, price tags, props and the whole background.",
    "- Front view, centered and symmetrical, as a neat flat-lay. Fully unfolded: nothing tucked, twisted or bunched.",
    `- ${CATEGORY_HINTS[category] ?? "Lay it flat facing front, neat and symmetrical, fully opened out so its whole shape is visible."}`,
    "- Smooth out wrinkles and creases while keeping the fabric's natural drape and texture.",
    "- Stay faithful to the original: exact colour, fabric, knit or weave texture, pattern, stitching, buttons, zips, pockets, logos and proportions. Do not add, remove or redesign any detail.",
    "- Match the colour exactly as photographed; don't make it darker, lighter or more saturated (charcoal stays charcoal, not black).",
    "- If part of the garment is hidden (covered by other clothes, a body or a fold) or cut off by the frame, complete it in the plainest, most likely way that continues what is visible: same fabric, a simple standard waistband, hem or neckline. Never invent ruffles, pleats, ribbing, trims, extra length or other decorative details that cannot be seen in the photo.",
    "- Keep the garment's real type and length: a top stays a top, it never becomes a dress.",
    "- Soft, even studio lighting with true-to-life colour. No harsh shadows, no text, no watermark.",
    "- The garment fills most of the frame with a small, even margin.",
    transparent
      ? "- Transparent background."
      : "- Pure white (#FFFFFF) background, no floor or shadow.",
  ].join("\n");
}

export type FrontView = { data: Buffer; mimeType: string; transparent: boolean };

// Optional: the previous attempt plus a note from you on what to change.
export type Revision = { note: string; previous?: { data: Buffer; mimeType: string } };

export async function frontView(
  data: Buffer,
  mimeType: string,
  category: Category,
  revision?: Revision,
): Promise<FrontView> {
  const { imageModel, transparent, imageSize } = config();

  const run = async (wantTransparent: boolean) => {
    const prompt: Part[] = [photo(data, mimeType), { text: frontViewPrompt(category, wantTransparent) }];
    if (revision?.note) {
      if (revision.previous)
        prompt.push(
          { text: "This was the previous attempt (second image). Use it as the starting point, but the original photo (first image) is the truth:" },
          photo(revision.previous.data, revision.previous.mimeType),
        );
      prompt.push({
        text: `The owner of the garment looked at the previous attempt and asks for this change. Follow it exactly, it overrides the instructions above where they conflict: "${revision.note}"`,
      });
    }
    const parts = await generate(imageModel, prompt, {
      responseModalities: ["IMAGE"],
      imageConfig: {
        aspectRatio: "3:4",
        imageSize,
        ...(wantTransparent ? { background: "TRANSPARENT" } : {}),
      },
    });
    const img = parts.find((p) => p.inlineData?.data);
    if (!img?.inlineData) throw new Error("Gemini didn't return an image. Try another photo.");
    return {
      data: Buffer.from(img.inlineData.data, "base64"),
      mimeType: img.inlineData.mimeType || "image/png",
      transparent: wantTransparent,
    };
  };

  if (!transparent) return run(false);
  try {
    return await run(true);
  } catch (e) {
    // Models without transparency support reject the option: fall back to plain white.
    if ((e as { status?: number }).status === 400) return run(false);
    throw e;
  }
}
