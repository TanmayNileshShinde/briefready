# BriefReady — Evidence-Grounded Project Brief Review

**CodeOfDuty Hackathon (Agentic AI Track) | Team: `team tara`**
- **Tanmay Shinde** (Team Leader) — Full-Stack & AI Pipeline
- **Antara Parab** — Frontend UI/UX & Testing

## What BriefReady Does
BriefReady turns vague client project requests (WhatsApp, Slack, or email messages) into an **evidence-grounded, editable draft brief** without inventing assumptions:
1. **Strict 3-Way Classification**: Separates **Confirmed** requirements, **Unclear** wording (`modern`, `simple`, `ASAP`, etc.), and **Missing** decisions (hosting, deadline, budget, content ownership, acceptance criteria).
2. **Programmatic Quote-Verification Post-Check**: Every Confirmed and Unclear item must cite a verbatim `sourceQuote` from the original request; any unverified item is automatically downgraded to Missing.
3. **Side-by-Side Quoted Source Panel**: Highlights Confirmed (emerald) and Unclear (amber) phrases directly in the pasted request.
4. **Editable Brief & Deliverables Checklist**: Placeholder-first brief (`To be confirmed` for unresolved fields) and interactive checklist.
5. **Prioritized Client Questions + One-Click Copy**: Ready-to-send questions ranked by urgency (`High` / `Medium` / `Low`).

## Tech Stack
- **Frontend**: Next.js 15 (App Router), React 19, Tailwind CSS, Lucide Icons
- **Backend / API**: Next.js API Route (`POST /api/analyze`)
- **Agentic AI**: Structured JSON LLM Pipeline (Gemini 2.5 Flash primary, Groq Llama 3.3 70B fallback, deterministic zero-assumption analyzer fallback)
- **Testing**: Vitest
- **Hosting**: Vercel (public, no login required)

## Local Setup
```bash
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY and/or GROQ_API_KEY (optional; deterministic fallback works even without keys)
npm run dev
```

## Verification
```bash
npm test
npm run build
```
