
import { useEffect, useRef, useState } from 'react';

import {
  useUser,
  useClerk,
  UserButton
} from '@clerk/react';

import { Link } from 'react-router-dom';

import {
  Sprout,
  LayoutDashboard,
  Mic,
  ClipboardList,
  ShieldAlert,
  ShieldCheck,
  Languages,
  Settings,
  Home,
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  Database,
  AudioLines,
  FileText,
  CircleAlert,
  Check,
  Leaf,
  ChevronRight,
  Info,
  LogOut,
  RotateCcw,
  Cpu
} from 'lucide-react';

import DashboardGrowth from './DashboardGrowth.jsx';

import './Dashboard.css';


// ==========================================
// AETHRIX — DASHBOARD CONFIGURATION
// ==========================================

const LANGUAGES = [
  ['en', 'English', 'Hello'],
  ['hi', 'Hindi', 'नमस्ते'],
  ['mr', 'Marathi', 'नमस्कार'],
  ['bn', 'Bengali', 'নমস্কার'],
  ['gu', 'Gujarati', 'નમસ્તે'],
  ['kn', 'Kannada', 'ನಮಸ್ಕಾರ'],
  ['ml', 'Malayalam', 'നമസ്കാരം'],
  ['pa', 'Punjabi', 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ'],
  ['ta', 'Tamil', 'வணக்கம்'],
  ['te', 'Telugu', 'నమస్కారం']
];


// ==========================================
// WORKSPACE OVERVIEW
// ==========================================

const METRICS = [
  {
    icon: Languages,
    value: '10',
    label: 'Target languages',
    description: 'Multilingual voice experience'
  },
  {
    icon: ClipboardList,
    value: '6',
    label: 'Required report fields',
    description: 'Structured crop information'
  },
  {
    icon: Database,
    value: 'Pending',
    label: 'Report storage',
    description: 'Database integration'
  },
  {
    icon: AudioLines,
    value: 'Demo',
    label: 'Workspace mode',
    description: 'Synthetic conversations'
  }
];


// ==========================================
// CROP HEALTH WARNING SIGNS
// ==========================================

const WARNING_SIGNS = [
  {
    title: 'Widespread leaf yellowing',
    description:
      'Yellowing across the entire crop plot.'
  },
  {
    title: 'Sudden crop wilting',
    description:
      'Rapid and widespread wilting of plants.'
  },
  {
    title: 'Unusual pest infestation',
    description:
      'A reported pest swarm or extensive pest activity.'
  }
];


// ==========================================
// SIDEBAR
// ==========================================

function Sidebar({
  open,
  close,
  openProfile
}) {

  const { signOut } = useClerk();

  const [signingOut, setSigningOut] =
    useState(false);

  const [error, setError] =
    useState('');


  // SIGN OUT

  async function handleSignOut() {

    setSigningOut(true);
    setError('');

    try {

      await signOut({
        redirectUrl: '/'
      });

    } catch {

      setError(
        'Unable to sign out. Please retry.'
      );

      setSigningOut(false);

    }

  }


  return (

    <aside
      id="dashboard-sidebar"
      className={`db-sidebar ${
        open ? 'db-open' : ''
      }`}
    >

      {/* SIDEBAR BRAND */}

      <div className="db-sidebar-top">

        <Link
          to="/"
          className="db-brand"
          onClick={close}
          aria-label="Aethrix home"
        >

          <span className="db-brand-icon">

            <Sprout size={26} />

          </span>

          <span>

            AETHRIX

            <small>
              VOICE FOR THE FIELD
            </small>

          </span>

        </Link>


        {/* MOBILE CLOSE BUTTON */}

        <button
          type="button"
          className="db-close-sidebar"
          aria-label="Close navigation"
          onClick={close}
        >

          <X size={21} />

        </button>

      </div>


      {/* SIDEBAR NAVIGATION */}

      <div className="db-sidebar-scroll">

        <nav aria-label="Dashboard navigation">

          <p className="db-nav-label">

            WORKSPACE

          </p>


          {/* OVERVIEW */}

          <a
            href="#overview"
            className="db-nav-link db-nav-active"
            onClick={close}
          >

            <LayoutDashboard size={19} />

            Overview

          </a>


          {/* VOICE ASSISTANT */}

          <Link
            to="/assistant"
            className="db-nav-link"
            onClick={close}
          >

            <Mic size={19} />

            Voice assistant

          </Link>


          {/* CROP REPORTS */}

          <Link
            to="/reports"
            className="db-nav-link"
            onClick={close}
          >

            <ClipboardList size={19} />

            Crop reports

          </Link>


          {/* ESCALATION GUIDE */}

          <a
            href="#escalation"
            className="db-nav-link"
            onClick={close}
          >

            <ShieldAlert size={19} />

            Escalation guide

          </a>


          {/* LANGUAGES */}

          <a
            href="#languages"
            className="db-nav-link"
            onClick={close}
          >

            <Languages size={19} />

            Languages

          </a>


          {/* ACCOUNT SECTION */}

          <p className="db-nav-label db-account-label">

            ACCOUNT

          </p>


          {/* MANAGE ACCOUNT */}

          <button
            type="button"
            className="db-nav-link"
            onClick={() => {
              close();
              openProfile();
            }}
          >

            <Settings size={19} />

            Manage account

          </button>


          {/* WEBSITE */}

          <Link
            to="/"
            className="db-nav-link"
            onClick={close}
          >

            <Home size={19} />

            Back to website

          </Link>


          {/* PRIVACY */}

          <Link
            to="/privacy"
            className="db-nav-link"
            onClick={close}
          >

            <ShieldCheck size={19} />

            Privacy

          </Link>

        </nav>

      </div>


      {/* SIDEBAR BOTTOM */}

      <div className="db-sidebar-bottom">

        <div className="db-event">

          <Leaf size={20} />

          <div>

            <strong>
              Hack Odisha 6.0
            </strong>

            <small>
              Gnani Voice AI
            </small>

            <small>
              PS1 · Agriculture
            </small>

          </div>

        </div>


        {/* SIGN OUT */}

        <button
          type="button"
          className="db-signout"
          disabled={signingOut}
          onClick={handleSignOut}
        >

          <LogOut size={18} />

          {signingOut
            ? 'Signing out...'
            : 'Sign out'}

        </button>


        {/* SIGN OUT ERROR */}

        {error && (

          <p
            className="db-sidebar-error"
            role="alert"
          >

            {error}

          </p>

        )}

      </div>

    </aside>

  );

}


// ==========================================
// DASHBOARD HEADER
// ==========================================

function DashboardHeader({
  name,
  menuOpen,
  toggleMenu,
  menuRef
}) {

  const date = new Intl.DateTimeFormat(
    'en-IN',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }
  ).format(new Date());


  return (

    <header className="db-topbar">

      {/* LEFT HEADER */}

      <div className="db-topbar-left">

        <button
          ref={menuRef}
          type="button"
          className="db-menu-button"
          aria-label="Toggle sidebar"
          aria-expanded={menuOpen}
          aria-controls="dashboard-sidebar"
          onClick={toggleMenu}
        >

          {menuOpen
            ? <X size={23} />
            : <Menu size={23} />}

        </button>

        <div>

          <p className="db-kicker">

            FARMER WORKSPACE

          </p>

          <h1>

            Dashboard

          </h1>

        </div>

      </div>


      {/* RIGHT HEADER */}

      <div className="db-topbar-right">

        <span className="db-date">

          {date}

        </span>

        <div className="db-header-divider" />

        <div className="db-user-info">

          <strong>{name}</strong>

          <small>My account</small>

        </div>

        <UserButton />

      </div>

    </header>

  );

}


// ==========================================
// WELCOME BANNER
// REALISTIC PLANT GROWTH ANIMATION
// ==========================================

function WelcomeBanner({ name }) {

  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? 'Good morning'
      : hour < 17
        ? 'Good afternoon'
        : 'Good evening';


  return (

    <section className="db-hero">

      {/* WELCOME CONTENT */}

      <div className="db-hero-copy">

        <span className="db-hero-label">

          <Leaf size={15} />

          YOUR FIELD. YOUR VOICE.

        </span>


        <h2>

          {greeting}, {name}.

        </h2>


        <p>

          Describe crop problems naturally,
          review your field report and seek
          timely agricultural assistance.

        </p>


        {/* WELCOME ACTIONS */}

        <div className="db-hero-actions">

          <Link
            to="/assistant"
            className="db-btn db-btn-gold"
          >

            <Mic size={18} />

            Start voice report

            <ArrowRight size={17} />

          </Link>


          <Link
            to="/reports"
            className="db-btn db-btn-light"
          >

            <FileText size={17} />

            View reports

          </Link>

        </div>

      </div>


      {/* ==================================
          REALISTIC PLANT GROWTH ANIMATION

          Soil digging
          Seed planting
          Compost addition
          Watering
          Germination
          Plant and root growth
      ================================== */}

      <DashboardGrowth />

    </section>

  );

}


// ==========================================
// WORKSPACE METRICS
// ==========================================

function Metrics() {

  return (

    <section
      className="db-stats"
      aria-label="Workspace overview"
    >

      {METRICS.map(metric => {

        const Icon = metric.icon;

        return (

          <article
            className="db-stat-card"
            key={metric.label}
          >

            <div className="db-stat-icon">

              <Icon size={22} />

            </div>

            <div>

              <p className="db-stat-label">

                {metric.label}

              </p>

              <strong className="db-stat-value">

                {metric.value}

              </strong>

              <small>

                {metric.description}

              </small>

            </div>

          </article>

        );

      })}

    </section>

  );

}


// ==========================================
// QUICK ACTIONS
// ==========================================

function QuickActions({ openProfile }) {

  return (

    <section className="db-card">

      <div className="db-card-heading">

        <div>

          <h2>Quick actions</h2>

          <p>
            Access your workspace tools.
          </p>

        </div>

      </div>


      <div className="db-quick-grid">


        {/* NEW REPORT */}

        <Link
          to="/assistant"
          className="db-quick-action"
        >

          <span className="db-action-icon">

            <Mic size={23} />

          </span>

          <strong>
            New voice report
          </strong>

          <p>
            Describe a crop problem.
          </p>

          <ArrowUpRight size={17} />

        </Link>


        {/* REPORT HISTORY */}

        <Link
          to="/reports"
          className="db-quick-action"
        >

          <span className="db-action-icon">

            <ClipboardList size={23} />

          </span>

          <strong>Crop reports</strong>

          <p>
            Explore report history.
          </p>

          <ArrowUpRight size={17} />

        </Link>


        {/* WARNING SIGNS */}

        <a
          href="#escalation"
          className="db-quick-action"
        >

          <span className="db-action-icon">

            <ShieldAlert size={23} />

          </span>

          <strong>Warning signs</strong>

          <p>
            When to seek assistance.
          </p>

          <ArrowUpRight size={17} />

        </a>


        {/* ACCOUNT SETTINGS */}

        <button
          type="button"
          className="db-quick-action"
          onClick={openProfile}
        >

          <span className="db-action-icon">

            <Settings size={23} />

          </span>

          <strong>Account settings</strong>

          <p>
            Manage your profile.
          </p>

          <ArrowUpRight size={17} />

        </button>

      </div>

    </section>

  );

}


// ==========================================
// INTERACTIVE SAMPLE FIELD REPORT
// ==========================================

function SampleReport() {

  const [area, setArea] =
    useState(2);


  const fields = [
    ['Crop', 'Cotton'],
    ['Sowing date', '10 October 2026'],
    ['Growth stage', 'Flowering'],
    ['Symptoms', 'Widespread leaf yellowing'],
    ['Affected area', `${area} acres`],
    ['Duration', '4 days']
  ];


  return (

    <section className="db-card">

      {/* REPORT HEADER */}

      <div className="db-card-heading">

        <div>

          <h2>
            Sample field report
          </h2>

          <p>
            Interactive report preview.
          </p>

        </div>

        <span className="db-tag">

          Sample

        </span>

      </div>


      {/* REPORT COMPLETENESS */}

      <div className="db-progress-label">

        <span>Report completeness</span>

        <strong>6 / 6</strong>

      </div>

      <progress
        value={6}
        max={6}
        aria-label="Sample report completeness"
      />


      {/* STRUCTURED REPORT FIELDS */}

      <dl
        className="db-fields"
        aria-live="polite"
      >

        {fields.map(([label, value]) => (

          <div key={label}>

            <dt>{label}</dt>

            <dd>{value}</dd>

          </div>

        ))}

      </dl>


      {/* ESCALATION ALERT */}

      <div className="db-alert">

        <CircleAlert size={21} />

        <div>

          <strong>

            Contact your local agriculture
            officer now.

          </strong>

          <p>

            Widespread leaf yellowing has
            been reported in this example.
            Seek prompt agricultural assistance.

          </p>

        </div>

      </div>


      {/* REPORT CORRECTION */}

      <div className="db-report-actions">

        <button
          type="button"
          className="db-btn db-btn-primary"
          disabled={area === 5}
          onClick={() => setArea(5)}
        >

          <Check size={16} />

          {area === 5
            ? 'Corrected to 5 acres'
            : 'Simulate area correction'}

        </button>


        <button
          type="button"
          className="db-btn db-btn-outline"
          onClick={() => setArea(2)}
        >

          <RotateCcw size={16} />

          Reset

        </button>

      </div>


      <p className="db-small">

        Synthetic example only.
        Changes are not saved to a database.

      </p>

    </section>

  );

}


// ==========================================
// CROP REPORT HISTORY
// ==========================================

function ReportHistory() {

  return (

    <section className="db-card db-history">

      <div className="db-card-heading">

        <div>

          <h2>Recent crop reports</h2>

          <p>
            Review your reporting activity.
          </p>

        </div>


        <Link
          to="/reports"
          className="db-text-link"
        >

          View all

          <ChevronRight size={17} />

        </Link>

      </div>


      {/* EMPTY STATE */}

      <div className="db-empty">

        <span className="db-empty-icon">

          <ClipboardList size={30} />

        </span>

        <h3>
          Report history coming soon
        </h3>

        <p>

          Saved crop-health reports will appear
          here once report storage is available.

        </p>


        <Link
          to="/assistant"
          className="db-btn db-btn-primary"
        >

          <Mic size={17} />

          Create a sample report

        </Link>

      </div>

    </section>

  );

}


// ==========================================
// OUTBREAK ESCALATION GUIDE
// ==========================================

function EscalationGuide() {

  return (

    <section
      id="escalation"
      className="db-section"
    >

      <div className="db-section-heading">

        <span className="db-kicker">

          CROP HEALTH & EARLY WARNING

        </span>

        <h2>

          Recognize warning signs.

        </h2>

        <p>

          Examples of observations that may
          require prompt agricultural assistance.

        </p>

      </div>


      {/* WARNING CARDS */}

      <div className="db-three-grid">

        {WARNING_SIGNS.map(sign => (

          <article
            className="db-card db-warning-card"
            key={sign.title}
          >

            <span className="db-warning-icon">

              <ShieldAlert size={23} />

            </span>

            <h3>{sign.title}</h3>

            <p>{sign.description}</p>

          </article>

        ))}

      </div>


      {/* AGRICULTURAL ASSISTANCE NOTICE */}

      <div className="db-notice">

        <ShieldCheck size={22} />

        <p>

          For serious or widespread crop
          symptoms, contact your local
          agriculture officer promptly.
          These examples do not establish
          a disease diagnosis.

        </p>

      </div>

    </section>

  );

}


// ==========================================
// MULTILINGUAL SHOWCASE
// ==========================================

function LanguageShowcase() {

  const [selected, setSelected] =
    useState('en');


  const current = LANGUAGES.find(
    language => language[0] === selected
  );


  return (

    <section
      id="languages"
      className="db-section"
    >

      <div className="db-section-heading">

        <span className="db-kicker">

          MULTILINGUAL EXPERIENCE

        </span>

        <h2>

          Every farmer deserves to be heard.

        </h2>

        <p>

          Explore the ten target languages
          planned for Aethrix.

        </p>

      </div>


      {/* LANGUAGE CARDS */}

      <div className="db-language-grid">

        {LANGUAGES.map(([code, name, greeting]) => (

          <button
            key={code}
            type="button"
            className={`db-language-card ${
              selected === code
                ? 'db-selected'
                : ''
            }`}
            aria-pressed={selected === code}
            onClick={() => setSelected(code)}
          >

            <strong lang={code}>

              {greeting}

            </strong>

            <small>{name}</small>

          </button>

        ))}

      </div>


      {/* SELECTED LANGUAGE */}

      <div className="db-notice">

        <Languages size={21} />

        <p aria-live="polite">

          Preview language:
          {' '}
          <strong>{current?.[1]}</strong>.

          {' '}
          Select your spoken language
          inside the voice assistant
          when creating a report.

        </p>

      </div>

    </section>

  );

}


// ==========================================
// GNANI VOICE AI TECHNOLOGY
// ==========================================

function Technology() {

  const models = [
    [
      'Prisma',
      'Streaming speech recognition',
      Mic
    ],
    [
      'Evon',
      'Structured crop report extraction',
      Cpu
    ],
    [
      'Timbre',
      'Multilingual voice read-back',
      AudioLines
    ]
  ];


  return (

    <section className="db-section">

      <div className="db-section-heading">

        <span className="db-kicker">

          VOICE INTELLIGENCE

        </span>

        <h2>

          Built around a voice-first architecture.

        </h2>

        <p>

          Planned Gnani Voice AI integration.

        </p>

      </div>


      {/* MODEL CARDS */}

      <div className="db-three-grid">

        {models.map(([name, description, Icon]) => (

          <article
            className="db-card"
            key={name}
          >

            <span className="db-action-icon">

              <Icon size={23} />

            </span>


            <h3 className="db-model-title">

              Gnani {name}

            </h3>


            <p className="db-muted">

              {description}

            </p>

          </article>

        ))}

      </div>

    </section>

  );

}


// ==========================================
// MAIN AETHRIX DASHBOARD
// ==========================================

export default function Dashboard() {

  const { user } = useUser();

  const { openUserProfile } =
    useClerk();


  const [menuOpen, setMenuOpen] =
    useState(false);


  const menuRef = useRef(null);


  // ========================================
  // PERSONALIZED USER INFORMATION
  // ========================================

  const firstName =
    user?.firstName || 'Farmer';

  const fullName =
    user?.fullName || firstName;


  // ========================================
  // MOBILE SIDEBAR KEYBOARD ACCESSIBILITY
  // ========================================

  useEffect(() => {

    if (!menuOpen) return;

    function onKey(event) {

      if (event.key === 'Escape') {

        setMenuOpen(false);

        menuRef.current?.focus();

      }

    }

    window.addEventListener(
      'keydown',
      onKey
    );

    return () => {

      window.removeEventListener(
        'keydown',
        onKey
      );

    };

  }, [menuOpen]);


  // ========================================
  // CLERK ACCOUNT MANAGEMENT
  // ========================================

  function manageAccount() {

    openUserProfile();

  }


  function closeMenu() {

    setMenuOpen(false);

  }


  // ========================================
  // DASHBOARD INTERFACE
  // ========================================

  return (

    <div className="db-shell">


      {/* SKIP NAVIGATION */}

      <a
        className="db-skip"
        href="#overview"
      >

        Skip to dashboard content

      </a>


      {/* SIDEBAR */}

      <Sidebar
        open={menuOpen}
        close={closeMenu}
        openProfile={manageAccount}
      />


      {/* MAIN WORKSPACE */}

      <div className="db-main">


        {/* HEADER */}

        <DashboardHeader
          name={fullName}
          menuOpen={menuOpen}
          toggleMenu={() =>
            setMenuOpen(value => !value)
          }
          menuRef={menuRef}
        />


        <main
          id="overview"
          className="db-content"
        >


          {/* WELCOME WITH REALISTIC VIDEO */}

          <WelcomeBanner
            name={firstName}
          />


          {/* DEMONSTRATION NOTICE */}

          <div className="db-prototype-note">

            <Info size={18} />

            <p>

              <strong>
                Prototype workspace.
              </strong>

              {' '}

              Use synthetic farmer information
              only. Live voice processing and
              persistent report storage are
              pending integration.

            </p>

          </div>


          {/* WORKSPACE OVERVIEW */}

          <Metrics />


          {/* QUICK ACTIONS AND REPORT */}

          <div className="db-content-grid">

            <QuickActions
              openProfile={manageAccount}
            />

            <SampleReport />

          </div>


          {/* REPORT HISTORY */}

          <ReportHistory />


          {/* OUTBREAK ESCALATION */}

          <EscalationGuide />


          {/* MULTILINGUAL LANGUAGES */}

          <LanguageShowcase />


          {/* GNANI TECHNOLOGY */}

          <Technology />


          {/* DASHBOARD FOOTER */}

          <footer className="db-footer">

            <span>

              © {new Date().getFullYear()}
              {' '}
              Aethrix

            </span>

            <span>

              Hack Odisha 6.0 · Gnani Voice AI

            </span>

            <Link to="/privacy">

              Privacy

            </Link>

          </footer>

        </main>

      </div>

    </div>

  );

}
