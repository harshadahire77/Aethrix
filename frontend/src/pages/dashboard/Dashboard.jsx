import { useEffect, useRef, useState } from 'react';


import {
  useUser,
  useAuth,
  useClerk,
  UserButton
} from '@clerk/react';

import { Link, useLocation } from 'react-router-dom';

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
import CropAssistant, { downloadConfirmedReport } from '../assistant/CropAssistant.jsx';
import { REPORT_FIELDS } from '../assistant/reportHistory.js';
import { fetchReports } from '../assistant/reportsApi.js';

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
    value: 'Cloud',
    label: 'Report storage',
    description: 'Supabase-backed report history'
  },
  {
    icon: AudioLines,
    value: 'Voice',
    label: 'Workspace mode',
    description: 'Synthetic test conversations'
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
  openProfile,
  isVoiceView,
  isReportsView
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

          <Link
            to="/dashboard"
            className={`db-nav-link${!isVoiceView && !isReportsView ? ' db-nav-active' : ''}`}
            aria-current={!isVoiceView && !isReportsView ? 'page' : undefined}
            onClick={close}
          >
            <LayoutDashboard size={19} />
            Overview
          </Link>


          {/* VOICE ASSISTANT */}

          <Link
            to="/dashboard?view=voice"
            className={`db-nav-link${isVoiceView ? ' db-nav-active' : ''}`}
            aria-current={isVoiceView ? 'page' : undefined}
            onClick={close}
          >

            <Mic size={19} />

            Voice assistant

          </Link>


          {/* CROP REPORTS */}

          <Link
            to="/dashboard?view=reports"
            className={`db-nav-link${isReportsView ? ' db-nav-active' : ''}`}
            aria-current={isReportsView ? 'page' : undefined}
            onClick={close}
          >

            <ClipboardList size={19} />

            Crop reports

          </Link>


          {/* ESCALATION GUIDE */}

          <Link
            to="/dashboard#escalation"
            className="db-nav-link"
            onClick={close}
          >

            <ShieldAlert size={19} />

            Escalation guide

          </Link>


          {/* LANGUAGES */}

          <Link
            to="/dashboard#languages"
            className="db-nav-link"
            onClick={close}
          >

            <Languages size={19} />

            Languages

          </Link>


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
  menuRef,
  isVoiceView,
  isReportsView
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

            {isVoiceView ? 'Voice assistant' : isReportsView ? 'Crop reports' : 'Dashboard'}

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
            to="/dashboard?view=voice"
            className="db-btn db-btn-gold"
          >

            <Mic size={18} />

            Start voice report

            <ArrowRight size={17} />

          </Link>


          <Link
            to="/dashboard?view=reports"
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
          to="/dashboard?view=voice"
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
          to="/dashboard?view=reports"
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

function ReportHistory({ userId, full = false }) {
  const {
    isLoaded,
    isSignedIn,
    getToken,
    userId: authUserId,
    sessionId,
  } = useAuth();

  const [history, setHistory] = useState(null);
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const [exporting, setExporting] = useState('');
  const [exportError, setExportError] = useState('');

  const limit = full ? 50 : 3;
  const authorized = Boolean(
    isLoaded && isSignedIn && userId && authUserId === userId
  );

  useEffect(() => {
    if (!authorized) return;

    const controller = new AbortController();
    const request = { owner: userId, sessionId, offset, limit, revision };

    async function refresh() {
      try {
        const data = await fetchReports(getToken, {
          limit,
          offset,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setHistory({
          ...request,
          records: data.reports,
          nextOffset: data.next_offset,
          error: '',
        });
      } catch (err) {
        if (controller.signal.aborted) return;

        setHistory({
          ...request,
          records: [],
          nextOffset: null,
          error: err.message || 'Could not load report history.',
        });
      }
    }

    refresh();
    return () => controller.abort();
  }, [authorized, userId, sessionId, getToken, limit, offset, revision]);

  const current =
    authorized &&
    history?.owner === userId &&
    history?.sessionId === sessionId &&
    history?.offset === offset &&
    history?.limit === limit &&
    history?.revision === revision;

  const loading = !isLoaded || (authorized && !current);
  const records = current ? history.records : [];
  const nextOffset = current ? history.nextOffset : null;
  const error = current
    ? history.error
    : isLoaded && !authorized
      ? 'Please sign in to access your reports.'
      : '';

  function refreshHistory() {
    setExportError('');
    setOffset(0);
    setRevision(value => value + 1);
  }

  async function exportSaved(record, format) {
    if (exporting) return;
    setExporting(`${record.session_id}:${format}`);
    setExportError('');
    try {
      await downloadConfirmedReport(format, record);
    } catch {
      setExportError(`Could not download ${format.toUpperCase()}. Please try again.`);
    } finally {
      setExporting('');
    }
  }
  return (
    <section className="db-card db-history">
      <div className="db-card-heading">
        <div>
          <h2>{full ? 'Crop report history' : 'Recent crop reports'}</h2>
          <p>
            {loading
              ? 'Loading crop reports...'
              : error
                ? 'Report history unavailable.'
                : `${records.length} confirmed ${records.length === 1 ? 'report' : 'reports'} displayed.`}
          </p>
        </div>
        <Link to={full ? '/dashboard?view=voice' : '/dashboard?view=reports'} className="db-btn db-btn-primary">
          {full ? 'New voice report' : 'View all reports'} <ChevronRight size={17}/>
        </Link>
      </div>
      <p className="db-small">
        Synthetic demo only. Confirmed reports are retrieved securely through
        your authenticated account.
      </p>
      <button
        type="button"
        className="db-btn db-btn-outline"
        onClick={refreshHistory}
        disabled={loading || !authorized}
      >
        <RotateCcw size={16} /> Refresh reports
      </button>
      {loading && (
        <p className="db-small" role="status">Loading your crop reports...</p>
      )}
      {error && <p role="alert" className="db-small">{error}</p>}
      {exportError && <p role="alert" className="db-small">{exportError}</p>}
      {!loading && !error && records.length === 0 && offset === 0 && <div className="db-empty">
        <span className="db-empty-icon"><ClipboardList size={30}/></span>
        <h3>No confirmed reports yet</h3>
        <p>Complete all six fields and say Yes to confirm. Successfully stored reports will appear here.</p>
        <Link to="/dashboard?view=voice" className="db-btn db-btn-primary"><Mic size={17}/> Create a voice report</Link>
      </div>}
      {records.map(record => (
        <article className="db-card" key={`${record.session_id}:${record.saved_at}`} style={{marginTop: 14}}>
          <div className="db-card-heading">
            <div>
              <h2>{record.report.crop}</h2>
              <p>{new Date(record.saved_at).toLocaleString('en-IN')} · {record.language || 'Language not recorded'}</p>
            </div>
            <span className="db-tag">Confirmed · 100%</span>
          </div>
          <details open={full ? true : undefined}>
            <summary>Report details</summary>
            <dl className="db-fields">
              {REPORT_FIELDS.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{record.report[key]}</dd></div>)}
            </dl>
            {record.escalation?.requires_escalation ? <div className="db-alert">
              <CircleAlert size={21}/><div><strong>Contact your local agriculture officer now.</strong>
              {record.escalation.reasons?.map((reason, i) => <p key={i}>{reason}</p>)}</div>
            </div> : <p className="db-small">{record.escalation ? 'No prototype escalation rule matched. This does not establish crop health.' : 'Escalation was not assessed.'}</p>}
            <div className="db-report-actions">
              {['pdf', 'txt', 'csv'].map(format => <button type="button" key={format} className="db-btn db-btn-outline" disabled={Boolean(exporting)} onClick={() => exportSaved(record, format)}><FileText size={16}/>{format.toUpperCase()}</button>)}
            </div>
          </details>
        </article>
      ))}
      {full && !loading && !error && (
        <>
          {offset > 0 && records.length === 0 && (
            <p className="db-small">No reports on this page. Return to the previous page or refresh.</p>
          )}
          <div className="db-report-actions">
            <button
              type="button"
              className="db-btn db-btn-outline"
              disabled={offset === 0}
              onClick={() => setOffset(value => Math.max(0, value - limit))}
            >
              Previous
            </button>
            <button
              type="button"
              className="db-btn db-btn-outline"
              disabled={nextOffset === null}
              onClick={() => {
                if (nextOffset !== null) setOffset(nextOffset);
              }}
            >
              Next
            </button>
          </div>
        </>
      )}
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

          Gnani Voice AI backend integration.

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
  const location = useLocation();
  const view = new URLSearchParams(location.search).get('view');
  const isVoiceView = view === 'voice';
  const isReportsView = view === 'reports';

  // Keep dashboard navigation and browser Back/Forward in sync.
  useEffect(() => {
    const section = location.hash.slice(1);
    if (section) {
      document.getElementById(section)?.scrollIntoView({ block: 'start' });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [location.key, location.hash, isVoiceView, isReportsView]);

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
        isVoiceView={isVoiceView}
        isReportsView={isReportsView}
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
          isVoiceView={isVoiceView}
        isReportsView={isReportsView}
        />


        <main
          id="overview"
          className="db-content"
          tabIndex={-1}
        >
          {isVoiceView ? (
            <div className="db-voice-workspace">
              <CropAssistant key={user?.id} embedded />
            </div>
          ) : isReportsView ? (
            <ReportHistory key={`reports:${user?.id}`} userId={user?.id} full />
          ) : (
            <>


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
                  only. Live voice processing is available for testing
                  in the voice assistant. Confirmed synthetic reports can be stored
                  in the server database when persistence is enabled.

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

              <ReportHistory key={`overview:${user?.id}`} userId={user?.id} />


              {/* OUTBREAK ESCALATION */}

              <EscalationGuide />


              {/* MULTILINGUAL LANGUAGES */}

              <LanguageShowcase />


              {/* GNANI TECHNOLOGY */}

              <Technology />


            </>
          )}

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
