import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      engines: {
        nvidia: Boolean(process.env.NVIDIA_API_KEY?.trim()),
        gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
        groq: Boolean(process.env.GROQ_API_KEY?.trim()),
        deterministic: true,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
