
import { useEffect, useRef, useState } from 'react';

import { useAuth, UserButton } from '@clerk/react';

import { Link, useLocation } from 'react-router-dom';

import {
  ArrowRight,
  Menu,
  Sprout,
  X
} from 'lucide-react';


// ==========================================
// NAVIGATION LINKS
// ==========================================

const links = [
  ['#features', 'Features'],
  ['#demo', 'Try demo'],
  ['#how-it-works', 'How it works'],
  ['#technology', 'Technology'],
  ['#faq', 'FAQ'],
  ['#team', 'Team']
];


// ==========================================
// AETHRIX NAVBAR
// ==========================================

export default function Navbar() {

  const { isLoaded, isSignedIn } = useAuth();

  const [open, setOpen] = useState(false);

  const toggle = useRef(null);

  const location = useLocation();

  const isHome = location.pathname === '/';


  // Close mobile menu using Escape.

  useEffect(() => {

    if (!open) return;

    function onKey(event) {

      if (event.key === 'Escape') {

        setOpen(false);

        toggle.current?.focus();

      }

    }

    window.addEventListener('keydown', onKey);

    return () =>
      window.removeEventListener('keydown', onKey);

  }, [open]);


  // Navigation links.

  function navigation() {

    return links.map(([hash, label]) => (

      <a
        key={hash}
        href={isHome ? hash : `/${hash}`}
        onClick={() => setOpen(false)}
      >
        {label}
      </a>

    ));

  }


  // Clerk authentication controls.

  function account() {

    if (!isLoaded) {

      return (
        <span
          className="ax-nav-loading"
          role="status"
        >
          Loading account…
        </span>
      );

    }

    if (isSignedIn) {

      return (
        <>
          <Link
            className="ax-btn ax-btn-solid"
            to="/dashboard"
            onClick={() => setOpen(false)}
          >
            Dashboard

            <ArrowRight size={16} />
          </Link>

          <UserButton />
        </>
      );

    }

    return (
      <>
        <Link
          className="ax-nav-login"
          to="/sign-in"
          onClick={() => setOpen(false)}
        >
          Sign in
        </Link>

        <Link
          className="ax-btn ax-btn-solid"
          to="/sign-up"
          onClick={() => setOpen(false)}
        >
          Get started

          <ArrowRight size={16} />
        </Link>
      </>
    );

  }


  // ========================================
  // NAVBAR INTERFACE
  // ========================================

  return (
    <header className="ax-nav">

      <div className="ax-container ax-nav-inner">

        {/* AETHRIX BRAND */}

        <Link
          className="ax-brand"
          to="/"
          aria-label="Aethrix home"
          onClick={() => setOpen(false)}
        >

          <span className="ax-brand-icon">
            <Sprout size={25} />
          </span>

          <span>
            AETHRIX

            <small>
              VOICE FOR THE FIELD
            </small>
          </span>

        </Link>


        {/* DESKTOP NAVIGATION */}

        <nav
          className="ax-desktop-links"
          aria-label="Main navigation"
        >
          {navigation()}
        </nav>


        {/* DESKTOP AUTHENTICATION */}

        <div className="ax-desktop-account">
          {account()}
        </div>


        {/* MOBILE MENU BUTTON */}

        <button

          ref={toggle}

          type="button"

          className="ax-menu-toggle"

          aria-label={
            open
              ? 'Close navigation'
              : 'Open navigation'
          }

          aria-expanded={open}

          aria-controls="ax-mobile-menu"

          onClick={() => setOpen(value => !value)}

        >

          {open ? <X /> : <Menu />}

        </button>

      </div>


      {/* MOBILE NAVIGATION */}

      {open && (

        <div
          className="ax-mobile-menu"
          id="ax-mobile-menu"
        >

          <nav aria-label="Mobile navigation">
            {navigation()}
          </nav>

          <div className="ax-mobile-account">
            {account()}
          </div>

        </div>

      )}

    </header>
  );

}
