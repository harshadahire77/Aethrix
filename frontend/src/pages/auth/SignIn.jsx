import { SignIn as ClerkSignIn } from '@clerk/react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sprout, Mic, Globe2, ClipboardCheck, ShieldCheck, Leaf } from 'lucide-react';
import './Auth.css';
import './AuthResponsive.css';

const features = [
  { icon: Mic, title: 'Speak naturally', description: 'Describe crop problems in your own voice.' },
  { icon: Globe2, title: 'Multilingual experience', description: 'Regional languages and English code-mixing.' },
  { icon: ClipboardCheck, title: 'Structured crop reports', description: 'Review and correct field information.' },
  { icon: ShieldCheck, title: 'Timely escalation', description: 'Know when to contact an agriculture officer.' },
];

const appearance = {
  variables: {
    colorPrimary: '#234b35',
    colorBackground: '#fffefa',
    colorInputBackground: '#f7f6f0',
    colorInputText: '#193a29',
    borderRadius: '0.65rem',
  },
  elements: {
    rootBox: { width: '100%', maxWidth: '420px', margin: '0 auto' },
    cardBox: { width: '100%', maxWidth: '420px', boxShadow: '0 12px 40px #204b350d' },
    card: { padding: '20px 22px', gap: '14px' },
    headerTitle: { fontSize: '1.25rem', lineHeight: '1.3' },
    headerSubtitle: { fontSize: '0.875rem' },
    socialButtons: { gap: '8px' },
    formFieldInput: { minHeight: '42px', fontSize: '16px' },
    formButtonPrimary: { minHeight: '44px' },
    footer: { padding: '10px 16px' },
  },
};

export default function SignIn() {
  return (
    <main className="ax-auth-page">
      <section className="ax-auth-brand-panel" aria-label="About Aethrix">
        <Link to="/" className="ax-auth-brand" aria-label="Aethrix home">
          <span className="ax-auth-brand-icon"><Sprout size={28} /></span>
          <span>AETHRIX<small>VOICE FOR THE FIELD</small></span>
        </Link>

        <div className="ax-auth-brand-content">
          <span className="ax-auth-eyebrow"><Leaf size={15} /> INTELLIGENCE ROOTED IN AGRICULTURE</span>
          <h1>Your voice.<br />Your field.<br /><em>A healthier tomorrow.</em></h1>
          <p className="ax-auth-description">A multilingual agricultural voice assistant to help farmers report crop problems and seek timely assistance.</p>
          <div className="ax-auth-features">
            {features.map(({ icon: Icon, title, description }) => (
              <article className="ax-auth-feature" key={title}>
                <span className="ax-auth-feature-icon"><Icon size={20} /></span>
                <div><h2>{title}</h2><p>{description}</p></div>
              </article>
            ))}
          </div>
        </div>

        <div className="ax-auth-field-art" aria-hidden="true">
          <svg viewBox="0 0 600 240" fill="none" preserveAspectRatio="none">
            <circle cx="470" cy="50" r="32" fill="#d7b66d" opacity="0.8" />
            <path d="M0 145 Q150 25 300 145 Q450 35 600 115 V240 H0Z" fill="#50775a" />
            <path d="M0 175 Q150 85 300 175 T600 145 V240 H0Z" fill="#3b6449" />
            <path d="M0 205 Q200 130 600 210 V240 H0Z" fill="#294f38" />
            <path d="M0 235 Q200 160 600 235" stroke="#91ab7c" strokeWidth="2" opacity="0.5" />
            <path d="M310 188V95 M310 145Q260 140 252 104Q295 103 310 145 M310 120Q330 75 370 80Q365 115 310 120" stroke="#c1d0a9" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <footer className="ax-auth-brand-footer">Hack Odisha 6.0 · PS1 Agriculture</footer>
      </section>

      <section className="ax-auth-form-panel" aria-label="Sign in to Aethrix">
        <header className="ax-auth-form-top">
          <Link to="/" className="ax-auth-back"><ArrowLeft size={17} /> Back to home</Link>
          <Link to="/" className="ax-auth-mobile-brand" aria-label="Aethrix home"><Sprout size={23} /> AETHRIX</Link>
        </header>

        <div className="ax-auth-form-content">
          <div className="ax-auth-form-stack">
            <nav className="ax-auth-tabs" aria-label="Account navigation">
              <Link to="/sign-in" aria-current="page">Sign in</Link>
              <Link to="/sign-up" >Create account</Link>
            </nav>
            <div className="ax-auth-clerk-wrapper">
              <ClerkSignIn
                routing="path"
                path="/sign-in"
                signUpUrl="/sign-up"
                signUpFallbackRedirectUrl="/dashboard"
                fallbackRedirectUrl="/dashboard"
                appearance={appearance}
              />
            </div>
            <p className="ax-auth-recovery">
              Forgot your password? Enter your email or username and continue. On the password step, select <strong>Forgot password?</strong> to recover your account.
            </p>
            <div className="ax-auth-safety-note">
              <ShieldCheck size={17} aria-hidden="true" />
              <p>Hackathon prototype. Use synthetic farmer and crop information only. No confidential field data. Reporting and referral, not diagnosis or treatment.</p>
            </div>
          </div>
        </div>

        <footer className="ax-auth-form-footer">
          <span>© {new Date().getFullYear()} Aethrix</span>
          <div><Link to="/about">About</Link><Link to="/privacy">Privacy</Link></div>
        </footer>
      </section>
    </main>
  );
}
