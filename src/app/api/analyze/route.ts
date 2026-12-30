import { NextRequest, NextResponse } from "next/server";
import { verifyAndNormalizeAnalysis, type RawAnalysisShape } from "@/lib/quoteVerifier";
import { buildDeterministicAnalysis } from "@/lib/fallbackAnalyzer";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are BriefReady, a strict Zero-Assumption Project Brief Reviewer.
Convert a client project request into concise, evidence-grounded JSON.

RULES:
1. NEVER invent or assume unstated details (page count, tech stack, deadline, budget).
2. "confirmed": concrete deliverables/features explicitly stated (e.g., "bakery business", "menu page", "photo gallery", "WhatsApp order button", "mobile-friendly"). Each MUST have "sourceQuote" copied VERBATIM (no wrapping quotes) from the request.
3. "unclear": ONLY vague/subjective words/phrases (e.g., "modern", "clean", "simple", "ASAP", "fast"). Each MUST have "sourceQuote" copied VERBATIM from the request and a short "clarificationReason".
4. "missing": critical omitted decisions (e.g., Launch date, Budget, Hosting & domain, Content/photos ownership, Acceptance criteria).
5. Keep every "title" under 6 words and "detail" under 16 words for speed.
6. In "draftBrief", write "To be confirmed" for any unresolved field.
7. Generate 4-5 concise "clientQuestions" ("high"|"medium"|"low") and a warm, concise "clientReply" acknowledging ONLY confirmed items and asking the questions.

Return ONLY valid JSON:
{
  "confirmed": [{ "title": string, "detail": string, "category": "deliverable"|"feature"|"timeline"|"constraint"|"responsibility"|"tech", "sourceQuote": string }],
  "unclear": [{ "title": string, "detail": string, "category": "deliverable"|"feature"|"timeline"|"constraint"|"responsibility"|"tech", "sourceQuote": string, "clarificationReason": string }],
  "missing": [{ "title": string, "detail": string, "category": "deliverable"|"feature"|"timeline"|"constraint"|"responsibility"|"tech" }],
  "draftBrief": { "projectTitle": string, "summary": string, "targetUsers": string, "timeline": string, "budgetAndHosting": string, "acceptanceCriteria": string },
  "deliverables": [{ "title": string, "status": "confirmed"|"to_be_confirmed", "sourceQuote": string | null }],
  "clientQuestions": [{ "priority": "high"|"medium"|"low", "question": string, "context": string }],
  "clientReply": string
}`;

function extractJsonObject(text: string): RawAnalysisShape | null {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as RawAnalysisShape;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as RawAnalysisShape;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callNvidiaModel(
  apiKey: string,
  model: string,
  requestText: string,
  timeoutMs: number
): Promise<{ result: RawAnalysisShape | null; reason?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.15,
        max_tokens: 2400,
        chat_template_kwargs: { enable_thinking: false },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `Client request:\n"""\n${requestText}\n"""` },
        ],
      }),
    });
    if (!res.ok) {
      return { result: null, reason: `${model}:http-${res.status}` };
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawText = data.choices?.[0]?.message?.content;
    if (!rawText) return { result: null, reason: `${model}:empty-content` };
    const parsed = extractJsonObject(rawText);
    if (!parsed) return { result: null, reason: `${model}:invalid-json` };
    return { result: parsed };
  } catch (err) {
    const msg = err instanceof Error && err.name === "AbortError" ? "timeout" : "network-error";
    return { result: null, reason: `${model}:${msg}` };
  } finally {
    clearTimeout(timer);
  }
}

let lastNvidiaError: string | undefined;

async function analyzeWithNvidia(requestText: string): Promise<RawAnalysisShape | null> {
  lastNvidiaError = undefined;
  const apiKey = process.env.NVIDIA_API_KEY?.trim();
  if (!apiKey) {
    lastNvidiaError = "no-nvidia-key";
    return null;
  }

  const configured = process.env.NVIDIA_MODEL?.trim();
  const candidates = Array.from(
    new Set(
      [
        "nvidia/nemotron-3.5-lightning-30b-a3b",
        configured,
        "qwen/qwen4-35b-a3b",
        "nvidia/nemotron-3.5-super-vl-120b-a12b",
      ].filter((m): m is string => Boolean(m))
    )
  );

  const errors: string[] = [];
  for (const model of candidates) {
    const res = await callNvidiaModel(apiKey, model, requestText, 20000);
    if (res.result) return res.result;
    if (res.reason) errors.push(res.reason);
  }

  lastNvidiaError = errors.join("; ");
  return null;
}

async function analyzeWithGemini(requestText: string): Promise<RawAnalysisShape | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: "user", parts: [{ text: `Client request:\n"""\n${requestText}\n"""` }] }],
          generationConfig: {
            temperature: 0.15,
            responseMimeType: "application/json",
          },
        }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;
    return extractJsonObject(rawText);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function analyzeWithGroq(requestText: string): Promise<RawAnalysisShape | null> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.15,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `Client request:\n"""\n${requestText}\n"""` },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawText = data.choices?.[0]?.message?.content;
    if (!rawText) return null;
    return extractJsonObject(rawText);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      requestText?: unknown;
      clientName?: unknown;
      settledAnswers?: Array<{ title?: unknown; answer?: unknown }>;
    } | null;
    const requestText = typeof body?.requestText === "string" ? body.requestText.trim() : "";
    const clientName =
      typeof body?.clientName === "string" && body.clientName.trim()
        ? body.clientName.trim().slice(0, 120)
        : undefined;
    const settledAnswers = Array.isArray(body?.settledAnswers)
      ? body.settledAnswers
          .map((s) => ({
            title: typeof s?.title === "string" ? s.title.trim() : "",
            answer: typeof s?.answer === "string" ? s.answer.trim() : "",
          }))
          .filter((s) => s.title && s.answer)
      : [];

    if (requestText.length < 10) {
      return NextResponse.json(
        { error: "Please paste at least 10 characters of a client project request." },
        { status: 400 }
      );
    }

    if (requestText.length > 12000) {
      return NextResponse.json(
        { error: "Request text is limited to 12,000 characters." },
        { status: 400 }
      );
    }

    const combinedInput =
      settledAnswers.length > 0
        ? `${requestText}\n\n[Agreed Decisions]\n${settledAnswers
            .map((s) => `- ${s.title}: ${s.answer}`)
            .join("\n")}`
        : requestText;

    let rawResult = await analyzeWithNvidia(combinedInput);
    let engine: "nvidia" | "gemini" | "groq" | "deterministic" = "nvidia";
    let aiNotice: string | undefined;

    if (!rawResult) {
      rawResult = await analyzeWithGemini(combinedInput);
      engine = "gemini";
    }

    if (!rawResult) {
      rawResult = await analyzeWithGroq(combinedInput);
      engine = "groq";
    }

    if (!rawResult) {
      rawResult = buildDeterministicAnalysis(combinedInput);
      engine = "deterministic";
      aiNotice =
        !process.env.NVIDIA_API_KEY?.trim() &&
        !process.env.GEMINI_API_KEY?.trim() &&
        !process.env.GROQ_API_KEY?.trim()
          ? "No AI API key configured; using deterministic fallback."
          : `AI providers unavailable (${lastNvidiaError || "timeout"}); using deterministic fallback.`;
    }

    const verified = verifyAndNormalizeAnalysis(combinedInput, rawResult, engine);
    // Keep originalRequest clean for source highlighting while preserving settled decisions in confirmed
    verified.originalRequest = requestText;
    if (settledAnswers.length > 0) {
      for (const s of settledAnswers) {
        if (!verified.confirmed.some((c) => c.detail.includes(s.answer))) {
          verified.confirmed.push({
            id: `settled-${verified.confirmed.length + 1}`,
            title: s.title,
            detail: `${s.title}: ${s.answer}`,
            category: "constraint",
            status: "confirmed",
            sourceQuote: null,
          });
        }
      }
    }
    if (clientName) {
      verified.clientName = clientName;
    }
    if (aiNotice) {
      verified.aiNotice = aiNotice;
    }
    return NextResponse.json(verified, {
      headers: {
        "Cache-Control": "no-store",
        "X-BriefReady-Engine": engine,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze project request. Please try again." },
      { status: 500 }
    );
  }
}
