import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="landing">
      <section className="hero">
        <span className="eyebrow">Zero-Assumption Scope Review</span>
        <h1>Agree the scope before you write the code.</h1>
        <p className="lead">
          Clients send vague requests on WhatsApp, Slack, and email. BriefReady separates confirmed requirements from unclear wording and missing decisions—then gives you a shareable sign-off link.
        </p>
        <div className="cta-row">
          <Link href="/workspace" className="btn">
            Open Workspace
          </Link>
          <Link href="/login" className="btn quiet">
            Sign in
          </Link>
        </div>
      </section>

      <section className="steps-grid" aria-label="How BriefReady works">
        <div className="step-card">
          <div className="step-num">01 • Paste</div>
          <h2>Quote-grounded extraction</h2>
          <p>
            Every confirmed requirement and vague phrase is matched verbatim against the original client message—no invented assumptions.
          </p>
        </div>
        <div className="step-card">
          <div className="step-num">02 • Settle</div>
          <h2>Resolve gaps &amp; vague terms</h2>
          <p>
            See subjective words like &ldquo;modern&rdquo; or &ldquo;ASAP&rdquo; highlighted inline, type agreed answers, or copy ready-to-send client questions.
          </p>
        </div>
        <div className="step-card">
          <div className="step-num">03 • Approve</div>
          <h2>Client scope sign-off</h2>
          <p>
            Send a clean sign-off link showing what is included and what is still undecided, so both sides agree before development starts.
          </p>
        </div>
      </section>
    </main>
  );
}
