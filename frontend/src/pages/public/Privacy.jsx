import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Sprout,
  ShieldCheck,
  UserRound,
  Mic,
  Database,
  Lock,
  FileText,
  Info,
} from "lucide-react";

import "./Privacy.css";

const sections = [
  {
    icon: UserRound,
    title: "Account & Authentication",
    description:
      "Aethrix uses Clerk for authentication and account management. Account information is processed to provide access to your personal workspace.",
  },
  {
    icon: Mic,
    title: "Voice Data Processing",
    description:
      "Voice recordings and text inputs are processed through the Aethrix backend and Gnani Voice AI services to generate structured crop-health reports and voice responses.",
  },
  {
    icon: Database,
    title: "Report Storage",
    description:
      "Confirmed crop reports may be stored in browser local storage. When server persistence is enabled, report and conversation data may also be stored in Supabase PostgreSQL.",
  },
  {
    icon: Lock,
    title: "Data Security",
    description:
      "Aethrix uses authenticated API requests and WebSocket connections. Server-side report retrieval is restricted to the authenticated report owner.",
  },
  {
    icon: FileText,
    title: "Data Retention & Your Choices",
    description:
      "You can export confirmed crop reports in PDF, TXT and CSV formats. You may clear browser-stored reports through your browser settings. This does not delete server-stored data. Server retention and deletion procedures are not yet finalized.",
  },
  {
    icon: ShieldCheck,
    title: "Third-Party Services",
    description:
      "Aethrix integrates Clerk, Gnani Voice AI, Supabase and hosting services. Information processed by these providers may be subject to their respective privacy policies.",
  },
  {
    icon: Info,
    title: "Prototype Limitations",
    description:
      "Aethrix is a hackathon prototype developed for HackOdisha 6.0. Use synthetic farmer information only. The platform supports crop-health reporting and agricultural officer referral, not diagnosis or treatment recommendations.",
  },
];

export default function Privacy() {
  return (
    <div className="privacy-page">
      <header className="privacy-header">
        <Link to="/" className="privacy-brand">
          <span className="privacy-logo">
            <Sprout size={27} />
          </span>

          <span>
            <strong>AETHRIX</strong>
            <small>VOICE FOR THE FIELD</small>
          </span>
        </Link>

        <ShieldCheck size={28} />
      </header>

      <main className="privacy-container">
        <Link to="/dashboard" className="privacy-back">
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <section className="privacy-hero">
          <span className="privacy-kicker">
            PRIVACY & DATA PROTECTION
          </span>

          <h1>Your data. Your privacy.</h1>

          <p>
            Understand how Aethrix handles your account
            information, voice inputs and crop-health reports.
          </p>

          <small>Last updated: December 13, 2026</small>
        </section>

        <div className="privacy-notice">
          <ShieldCheck size={26} />

          <div>
            <strong>Privacy-conscious crop reporting</strong>
            <p>
              Use synthetic farmer information when testing
              this hackathon prototype.
            </p>
          </div>
        </div>

        <section
          className="privacy-sections"
          aria-label="Privacy policy"
        >
          {sections.map(({ icon: Icon, title, description }) => (
            <article className="privacy-card" key={title}>
              <div className="privacy-icon">
                <Icon size={23} />
              </div>

              <div>
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
            </article>
          ))}
        </section>

        <footer className="privacy-footer">
          <p>
            © {new Date().getFullYear()} AETHRIX
          </p>

          <p>
            HackOdisha 6.0 · Gnani Voice AI · PS1 Agriculture
          </p>

          <Link to="/">Back to website</Link>
        </footer>
      </main>
    </div>
  );
}
