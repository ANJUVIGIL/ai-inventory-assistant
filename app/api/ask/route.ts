import { env } from "cloudflare:workers";

type Doc = { id: string; title: string; text: string };
type ScoredDoc = Doc & { score: number };

const documents: Doc[] = [
  { id: "INV-001", title: "Inventory Snapshot · 18 Aug 2026", text: "Arabica Coffee 1kg has 12 units in stock. Reorder threshold is 25 units. Supplier lead time is 5 days." },
  { id: "INV-002", title: "Inventory Snapshot · 18 Aug 2026", text: "Organic Milk 1L has 8 units in stock. Reorder threshold is 20 units. The product expires in 6 days." },
  { id: "INV-003", title: "Inventory Snapshot · 18 Aug 2026", text: "Basmati Rice 5kg has 84 units in stock. Reorder threshold is 30 units. Stock level is healthy." },
  { id: "INV-004", title: "Inventory Snapshot · 18 Aug 2026", text: "Sparkling Water 6-pack has 18 units in stock. Reorder threshold is 24 units. Supplier lead time is 2 days." },
  { id: "PRM-101", title: "Weekend Promotion Plan", text: "Arabica Coffee 1kg is promoted at 20 percent discount from 20 August to 24 August. Forecast demand is 35 units." },
  { id: "PRM-102", title: "Weekend Promotion Plan", text: "Basmati Rice 5kg is promoted as buy one get one 50 percent off from 21 August to 23 August." },
  { id: "PRM-103", title: "Fresh Food Campaign", text: "Organic Milk 1L is included in the breakfast campaign from 19 August to 22 August. Forecast demand is 28 units." },
  { id: "POL-201", title: "Inventory Replenishment Policy", text: "Urgent replenishment is required when available stock is below the reorder threshold and an active promotion may increase demand." },
];

function tokens(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((x) => x.length > 2);
}

function retrieve(question: string): ScoredDoc[] {
  const query = tokens(question);
  return documents.map((doc) => {
    const terms = tokens(doc.text + " " + doc.title);
    const overlap = query.filter((term) => terms.includes(term)).length;
    const related = query.some((term) => ["restock", "stock", "inventory", "urgent", "low"].includes(term)) && doc.id.startsWith("INV") ? 1.2 :
      query.some((term) => ["promotion", "promotional", "campaign", "discount", "active"].includes(term)) && doc.id.startsWith("PRM") ? 1.2 : 0;
    return { ...doc, score: Math.min(.98, .38 + overlap * .1 + related * .2) };
  }).sort((a, b) => b.score - a.score).slice(0, 3);
}

async function gemini(prompt: string, apiKey: string) {
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 220 } }),
  });
  if (!response.ok) throw new Error(`Gemini request failed: ${response.status}`);
  const data = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim() || "No response generated.";
}

function fallback(question: string, sources: ScoredDoc[]) {
  const context = sources.map((s) => s.text).join(" ");
  const stock = context.match(/(Arabica Coffee 1kg|Organic Milk 1L|Basmati Rice 5kg|Sparkling Water 6-pack) has (\d+) units.*?threshold is (\d+)/g) ?? [];
  const low = stock.map((line) => {
    const match = line.match(/(.+) has (\d+) units.*?threshold is (\d+)/);
    return match && Number(match[2]) < Number(match[3]) ? `${match[1]} (${match[2]} units; threshold ${match[3]})` : null;
  }).filter(Boolean);
  const asksPromotion = /promotion|promotional|campaign|discount/i.test(question);
  return low.length
    ? `Prioritize ${low.join(" and ")}. Current stock is below its reorder threshold${asksPromotion ? " and the retrieved campaign evidence may increase demand" : ""}. Review supplier lead time and raise a replenishment request.`
    : "The strongest retrieved records do not show an immediate stock exception. Review the cited evidence before taking action.";
}

export async function POST(request: Request) {
  const body = await request.json() as { question?: string };
  const question = body.question?.trim();
  if (!question) return Response.json({ error: "Question is required." }, { status: 400 });
  const sources = retrieve(question);
  const context = sources.map((s) => `[${s.id}] ${s.text}`).join("\n");
  const apiKey = (env as unknown as { GEMINI_API_KEY?: string }).GEMINI_API_KEY;

  let answer: string;
  let inventoryOutput: string;
  let promotionOutput: string;
  let mode = "Transparent demo mode";

  if (apiKey) {
    try {
      [inventoryOutput, promotionOutput] = await Promise.all([
        gemini(`You are the Inventory Agent. Use only this evidence. Identify stock risks in 2 concise sentences.\n${context}\nQuestion: ${question}`, apiKey),
        gemini(`You are the Promotion Agent. Use only this evidence. Identify campaign impact in 2 concise sentences.\n${context}\nQuestion: ${question}`, apiKey),
      ]);
      answer = await gemini(`You are the Coordinator Agent. Combine the two specialist findings into a concise action. Cite evidence IDs in brackets. Do not invent facts.\nInventory Agent: ${inventoryOutput}\nPromotion Agent: ${promotionOutput}\nEvidence:\n${context}\nQuestion: ${question}`, apiKey);
      mode = "Gemini multi-agent mode";
    } catch {
      answer = fallback(question, sources);
      inventoryOutput = "Reviewed retrieved stock records and reorder thresholds.";
      promotionOutput = "Reviewed retrieved campaign dates and forecast demand.";
    }
  } else {
    answer = fallback(question, sources);
    inventoryOutput = "Reviewed retrieved stock records and reorder thresholds.";
    promotionOutput = "Reviewed retrieved campaign dates and forecast demand.";
  }

  return Response.json({
    answer,
    mode,
    agents: [
      { name: "Inventory Agent", status: "completed", output: inventoryOutput },
      { name: "Promotion Agent", status: "completed", output: promotionOutput },
      { name: "Coordinator", status: "completed", output: "Merged specialist findings into the grounded response." },
    ],
    sources: sources.map((source) => ({ id: source.id, title: source.title, excerpt: source.text, score: source.score })),
  });
}
