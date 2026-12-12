
import { Link } from 'react-router-dom';

import {
  Sprout,
  ArrowUp,
  Trophy,
  ShieldCheck
} from 'lucide-react';

import './Footer.css';


// ==========================================
// PROJECT CONFIGURATION
// ==========================================

const GITHUB_URL =
  'https://github.com/harshadahire77/Aethrix';


// ==========================================
// GITHUB ICON
// ==========================================

function GitHubIcon({ size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.03-.7.08-.69.08-.69 1.14.08 1.74 1.17 1.74 1.17 1.01 1.73 2.65 1.23 3.3.94.1-.73.39-1.23.71-1.51-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.09 1.15a10.8 10.8 0 0 1 5.63 0c2.14-1.45 3.08-1.15 3.08-1.15.62 1.55.23 2.7.12 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.63 5.28-5.14 5.55.4.35.76 1.03.76 2.08v3.1c0 .3.2.65.77.54A11.25 11.25 0 0 0 12 .75Z" />
    </svg>
  );
}


// ==========================================
// COMPACT AETHRIX FOOTER
// ==========================================

export default function Footer() {

  return (
    <footer className="ax-compact-footer">

      <div className="ax-container">

        <div className="ax-cf-grid">


          {/* BRAND & GITHUB */}

          <div className="ax-cf-brand">

            <Link
              to="/"
              className="ax-cf-logo"
              aria-label="Aethrix home"
            >

              <span className="ax-cf-logo-icon">
                <Sprout size={25} />
              </span>

              <span>

                AETHRIX

                <small>
                  VOICE FOR THE FIELD
                </small>

              </span>

            </Link>

            <p>
              Empowering farmers through
              multilingual voice intelligence
              and structured crop-health reporting.
            </p>

            <a
              className="ax-cf-github"
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="View Aethrix on GitHub"
              aria-label="Aethrix GitHub repository"
            >
              <GitHubIcon size={20} />
            </a>

          </div>


          {/* QUICK LINKS */}

          <nav
            className="ax-cf-navigation"
            aria-label="Footer navigation"
          >

            <h3>Quick links</h3>

            <div className="ax-cf-links">

              <a href="/#features">Features</a>

              <a href="/#demo">Try demo</a>

              <a href="/#how-it-works">
                How it works
              </a>

              <a href="/#technology">
                Technology
              </a>

              <a href="/#faq">FAQ</a>

              <a href="/#team">Our team</a>

              <Link to="/about">About</Link>

              <Link to="/privacy">Privacy</Link>

            </div>

          </nav>


          {/* HACKATHON DETAILS */}

          <div className="ax-cf-project">

            <h3>

              <Trophy
                size={19}
                aria-hidden="true"
              />

              Hack Odisha 6.0

            </h3>

            <p className="ax-cf-track">
              Gnani Voice AI · Agriculture
            </p>

            <div className="ax-cf-problem">

              <span>PROBLEM STATEMENT — PS1</span>

              <strong>
                Voice Crop-Health Log for Farmers
              </strong>

            </div>

          </div>

        </div>


        {/* RESPONSIBLE AI NOTE */}

        <div className="ax-cf-safety">

          <ShieldCheck
            size={17}
            aria-hidden="true"
          />

          <p>
            Aethrix supports crop-health reporting
            and expert referral, not disease diagnosis
            or treatment advice. Synthetic data only.
          </p>

        </div>


        {/* COPYRIGHT */}

        <div className="ax-cf-bottom">

          <span>
            © {new Date().getFullYear()} Aethrix.
            All rights reserved.
          </span>

          <span className="ax-cf-credit">
            Designed & developed by
            {' '}
            <strong>Team AETHRIX</strong>
          </span>

          <a
            href="#top"
            className="ax-cf-top"
            aria-label="Back to top"
          >

            Back to top

            <ArrowUp size={15} />

          </a>

        </div>

      </div>

    </footer>
  );

}
