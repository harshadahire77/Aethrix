
import { SignUp as ClerkSignUp } from '@clerk/react';
import { Link } from 'react-router-dom';

import {
  ArrowLeft,
  Sprout,
  Mic,
  Globe2,
  ClipboardCheck,
  ShieldCheck,
  Leaf
} from 'lucide-react';

import './Auth.css';

// ==========================================
// AETHRIX — REGISTRATION FEATURES
// ==========================================

const features = [
  {
    icon: Mic,
    title: 'Voice-first reporting',
    description:
      'Describe crop problems naturally without typing.'
  },
  {
    icon: Globe2,
    title: 'Your language, your voice',
    description:
      'Designed for ten regional and supported languages.'
  },
  {
    icon: ClipboardCheck,
    title: 'Structured field reports',
    description:
      'Turn spoken crop information into organized reports.'
  },
  {
    icon: ShieldCheck,
    title: 'Timely agricultural assistance',
    description:
      'Recognize outbreak warning signs and know when to contact an agriculture officer.'
  }
];


// ==========================================
// SIGN-UP PAGE
// ==========================================

function SignUp() {
  return (
    <main className="auth-page">

      {/* ==================================
          BRAND PANEL
      ================================== */}

      <section className="auth-brand-panel">

        <Link
          to="/"
          className="auth-brand"
          aria-label="Aethrix home"
        >
          <span className="auth-brand-icon">
            <Sprout size={28} />
          </span>

          <span>
            AETHRIX

            <small>
              VOICE FOR THE FIELD
            </small>
          </span>
        </Link>


        {/* BRAND CONTENT */}

        <div className="auth-brand-content">

          <div className="auth-eyebrow">
            <Leaf size={16} />

            INTELLIGENCE ROOTED IN AGRICULTURE
          </div>

          <h1>
            Better reporting.

            <br />

            Stronger farms.

            <br />

            <em>One voice at a time.</em>
          </h1>

          <p className="auth-brand-description">
            Join Aethrix and explore a smarter
            way to report crop-health problems,
            review field information and seek
            timely agricultural assistance.
          </p>


          {/* PLATFORM FEATURES */}

          <div className="auth-features">

            {features.map(feature => {

              const Icon = feature.icon;

              return (
                <article
                  className="auth-feature"
                  key={feature.title}
                >

                  <div className="auth-feature-icon">
                    <Icon size={22} />
                  </div>

                  <div>

                    <h3>
                      {feature.title}
                    </h3>

                    <p>
                      {feature.description}
                    </p>

                  </div>

                </article>
              );
            })}

          </div>

        </div>


        {/* AGRICULTURAL BACKGROUND ART */}

        <div
          className="auth-field-art"
          aria-hidden="true"
        >

          <svg
            viewBox="0 0 600 240"
            fill="none"
            preserveAspectRatio="none"
          >

            <circle
              cx="470"
              cy="50"
              r="32"
              fill="#d7b66d"
              opacity="0.8"
            />

            <path
              d="M0 145 Q150 25 300 145 Q450 35 600 115 V240 H0Z"
              fill="#50775a"
            />

            <path
              d="M0 175 Q150 85 300 175 T600 145 V240 H0Z"
              fill="#3b6449"
            />

            <path
              d="M0 205 Q200 130 600 210 V240 H0Z"
              fill="#294f38"
            />

            <path
              d="M0 235 Q200 160 600 235"
              stroke="#91ab7c"
              strokeWidth="2"
              opacity="0.5"
            />

            <path
              d="M310 188V95 M310 145Q260 140 252 104Q295 103 310 145 M310 120Q330 75 370 80Q365 115 310 120"
              stroke="#c1d0a9"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

          </svg>

        </div>


        {/* BRAND FOOTER */}

        <div className="auth-brand-footer">
          Hack Odisha 6.0 · PS1 Agriculture
        </div>

      </section>


      {/* ==================================
          REGISTRATION PANEL
      ================================== */}

      <section className="auth-form-panel">

        <div className="auth-form-top">

          <Link
            to="/"
            className="auth-back-link"
          >
            <ArrowLeft size={18} />

            Back to home
          </Link>

          <div className="auth-mobile-brand">
            <Sprout size={24} />

            AETHRIX
          </div>

        </div>


        <div className="auth-form-content">

          {/* WELCOME TEXT */}

          <div className="auth-welcome">

            <span className="auth-welcome-label">
              GET STARTED WITH AETHRIX
            </span>

            <h2>
              Let's grow together.
            </h2>

            <p>
              Create your account and explore
              the Aethrix agricultural voice
              assistant.
            </p>

          </div>


          {/* ==================================
              CLERK SIGN-UP COMPONENT
          ================================== */}

          <div className="auth-clerk-wrapper">

            <ClerkSignUp

              routing="path"

              path="/sign-up"

              signInUrl="/sign-in"

              fallbackRedirectUrl="/dashboard"

              signInFallbackRedirectUrl="/dashboard"

              appearance={{
                elements: {
                  rootBox: {
                    width: '100%',
                    maxWidth: '420px'
                  },

                  cardBox: {
                    width: '100%',
                    maxWidth: '420px'
                  }
                }
              }}

            />

          </div>


          {/* SYNTHETIC DATA NOTICE */}

          <div className="auth-safety-note">

            <ShieldCheck size={19} />

            <p>
              Hackathon prototype. Use synthetic
              farmer and crop information only.
              Do not submit confidential field data.
              Aethrix provides reporting and
              referral support, not crop diagnosis
              or treatment recommendations.
            </p>

          </div>

        </div>


        {/* ==================================
            AUTHENTICATION FOOTER
        ================================== */}

        <footer className="auth-form-footer">

          <span>
            © {new Date().getFullYear()} Aethrix
          </span>

          <div>

            <Link to="/about">
              About
            </Link>

            <Link to="/privacy">
              Privacy
            </Link>

          </div>

        </footer>

      </section>

    </main>
  );
}

export default SignUp;
