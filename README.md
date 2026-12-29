# BriefReady — Evidence-Grounded Project Brief Review

**CodeOfDuty Hackathon (Agentic AI Track) | Team: `team tara`**
- **Tanmay Shinde** (`@TanmayNileshShinde`, Team Leader) — Full-Stack & AI Pipeline
- **Antara Parab** (`@Antara-Parab`) — Frontend UI/UX & Testing

## What BriefReady Does
BriefReady turns vague client project requests (WhatsApp, Slack, or email messages) into an **evidence-grounded, editable draft brief** organized by client, without inventing assumptions:
1. **Multi-Client Organization**: Select or create clients on `/`, keep active client context across all pages, and browse client-grouped briefs in `/library`.
2. **Strict 3-Way Classification (`/`)**: Separates **Confirmed** requirements, **Unclear** wording (`modern`, `simple`, `ASAP`, etc.), and **Missing** decisions (hosting, deadline, budget, content ownership, acceptance criteria).
3. **Programmatic Quote-Verification Post-Check**: Every Confirmed and Unclear item must cite a verbatim `sourceQuote` from the original request; any unverified item is automatically downgraded to Missing.
4. **Editable Brief (`/brief`) & Deliverables (`/deliverables`)**: Placeholder-first brief (`To be confirmed` for unresolved fields), interactive checklist, one-click Copy Markdown, and `.md` file download.
5. **Prioritized Client Questions (`/questions`)**: Ready-to-send questions ranked by urgency (`High` / `Medium` / `Low`) with one-click copy.

## Tech Stack
- **Frontend**: Next.js 15 (App Router), React 19, Tailwind CSS, Lucide Icons
- **Backend / API**: Next.js API Routes (`POST /api/analyze`, `GET /api/health`)
- **Agentic AI**: Structured JSON LLM Pipeline (`nvidia/nemotron-3.5-super-vl-120b-a12b` via NVIDIA NIM primary, Gemini 2.5 Flash & Groq Llama 3.3 fallbacks, plus deterministic zero-assumption fallback)
- **Testing**: Vitest (`tests/quoteVerifier.test.ts`)
- **Hosting**: Vercel (public, no login required)

## Local Setup
```bash
npm install
cp .env.example .env.local
# Add NVIDIA_API_KEY (and optionally GEMINI_API_KEY / GROQ_API_KEY)
npm run dev
```

## Verification
```bash
npm test
npm run build
```
