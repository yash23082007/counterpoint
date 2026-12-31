import type { InfoPage } from "../../hooks/usePage";
import { FulcrumLogo } from "../landing/LandingView";
import { ThemeToggle } from "./ThemeToggle";

const pages = {
  "/terms": "Terms of Service",
  "/privacy": "Privacy Policy",
  "/contact": "Contact",
} as const;

export function SiteFooter({ navigate }: { navigate: (path: InfoPage) => void }) {
  return (
    <footer className="pub-footer">
      <span>Counterpoint — The Art of Better Decisions</span>
      <nav aria-label="Legal and support">
        {(Object.keys(pages) as InfoPage[]).map((path) => (
          <a key={path} className="pub-link" href={path} onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            event.preventDefault();
            navigate(path);
          }}>{pages[path]}</a>
        ))}
      </nav>
    </footer>
  );
}

function Contact() {
  const email = import.meta.env.VITE_SUPPORT_EMAIL?.trim();
  return (
    <>
      <p>For help with your account, a privacy request or a problem with a brief, contact the Counterpoint maintainer. Include the step you tried and any error message.</p>
      <p>Keep passwords, reset links and private decision details out of support requests.</p>
      {email
        ? <a href={`mailto:${email}`}>{email}</a>
        : <a href="https://github.com/yash23082007" target="_blank" rel="noopener noreferrer">Find the maintainer on GitHub ↗</a>}
    </>
  );
}

export function InfoView({ page, onBack }: { page: InfoPage; onBack: () => void }) {
  return (
    <div className="pub-shell">
      <header className="pub-header">
        <FulcrumLogo onClick={onBack} />
        <div className="pub-header-actions"><ThemeToggle className="pub-theme" /></div>
      </header>
      <main className="pub-info">
        <button className="pub-link pub-back" onClick={onBack}>← Back to overview</button>
        <h1 className="pub-headline">{pages[page]}</h1>
        {page === "/terms" && (
          <>
            <h2>Using Counterpoint</h2>
            <p>By using Counterpoint, you agree to protect your account, use the service lawfully and submit only material you have permission to share. Do not access other accounts, disrupt the service or bypass usage limits.</p>
            <h2>Your decisions</h2>
            <p>You retain your rights to the material you provide. You allow Counterpoint to process it with its providers to produce and save your analyses. See the <a href="/privacy">Privacy Policy</a> for details.</p>
            <p>AI-generated arguments, citations and scores can be wrong. Check important claims against the original sources and seek qualified advice where appropriate. You are responsible for your choices.</p>
            <h2>Access and availability</h2>
            <p>Usage limits and provider availability can interrupt analysis. You can export your saved decisions or delete your account in Account settings.</p>
          </>
        )}
        {page === "/privacy" && (
          <>
            <h2>Account and browser data</h2>
            <p>We store your email address, a salted password hash and session records. An HttpOnly cookie keeps you signed in for up to seven days. We use hashed network identifiers to limit repeated requests. We store a hash of your recovery code. When email recovery is enabled, Resend processes your email address and reset link on request.</p>
            <p>The free demo uses temporary storage. A restart or deployment can erase accounts and decisions. Export important results while you are signed in.</p>
            <p>Your browser can store theme and criteria preferences locally and an unfinished decision in tab session storage. Clear site data to remove browser copies.</p>
            <h2>What leaves the workspace</h2>
            <p>Tavily receives the decision topic and criteria for web research. Keep identifying details out of those fields. The separate personal context field is excluded from web searches.</p>
            <p>Groq and Google Gemini process decision material to generate analysis and support related features. Depending on the feature, this can include private context, extracted document text, images, saved decisions and outcomes.</p>
            <h2>Saved records and deletion</h2>
            <p>We store decisions, analyses, evidence, outcomes and diagnostic records to provide history and follow-up reviews. In Account settings you can download a JSON export or delete your account and its associated records from the app database. External providers handle data under their own retention policies.</p>
          </>
        )}
        {page !== "/contact" && <h2>Contact</h2>}
        <Contact />
      </main>
    </div>
  );
}
