
import { useEffect, useRef, useState } from 'react';

import { useAuth } from '@clerk/react';

import Navbar from '../../components/layout/Navbar.jsx';

import Footer from '../../components/layout/Footer.jsx';

import Team from '../../components/landing/Team.jsx';

import {
  Hero,
  TechnologyStrip,
  VoiceDemo,
  ProblemSolution,
  BentoFeatures,
  LanguageShowcase,
  HowItWorks,
  CropExplorer,
  ReportPreview,
  EscalationShowcase,
  AIArchitecture,
  Accessibility,
  ResponsibleAI,
  FAQ,
  CTA
} from '../../components/landing/LandingSections.jsx';

import './Landing.css';


// ==========================================
// AETHRIX — MAIN LANDING PAGE
// ==========================================

export default function Landing() {

  const { isSignedIn } = useAuth();

  const [largeText, setLargeText] =
    useState(false);

  const [highContrast, setHighContrast] =
    useState(false);

  const [reduceMotion, setReduceMotion] =
    useState(false);

  const mainRef = useRef(null);


  // ========================================
  // CLERK BASED NAVIGATION
  // ========================================

  const startPath = isSignedIn
    ? '/assistant'
    : '/sign-up';


  // ========================================
  // SCROLL REVEAL ANIMATION
  // ========================================

  useEffect(() => {

    if (
      reduceMotion ||
      !('IntersectionObserver' in window) ||
      window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches
    ) {
      return;
    }

    const observer = new IntersectionObserver(

      entries => {

        entries.forEach(entry => {

          if (!entry.isIntersecting) return;

          entry.target.classList.add(
            'ax-revealed'
          );

          observer.unobserve(entry.target);

        });

      },

      {
        threshold: 0.08
      }

    );

    mainRef.current
      ?.querySelectorAll('.ax-section')
      .forEach(section => {
        observer.observe(section);
      });

    return () => observer.disconnect();

  }, [reduceMotion]);


  // ========================================
  // ACCESSIBILITY CLASSES
  // ========================================

  const siteClass = [
    'ax-site',

    largeText
      ? 'ax-large'
      : '',

    highContrast
      ? 'ax-contrast'
      : '',

    reduceMotion
      ? 'ax-no-motion'
      : ''

  ].filter(Boolean).join(' ');


  // ========================================
  // LANDING PAGE
  // ========================================

  return (
    <div
      id="top"
      className={siteClass}
    >

      <a
        className="ax-skip"
        href="#landing-main"
      >
        Skip to content
      </a>


      {/* NAVIGATION */}

      <Navbar />


      <main
        id="landing-main"
        ref={mainRef}
      >

        {/* HERO WITH PLANT ANIMATION */}

        <Hero
          startPath={startPath}
          reduceMotion={reduceMotion}
        />


        {/* GNANI TECHNOLOGY */}

        <TechnologyStrip />


        {/* INTERACTIVE VOICE DEMO */}

        <VoiceDemo />


        {/* PROBLEM AND SOLUTION */}

        <ProblemSolution />


        {/* PLATFORM FEATURES */}

        <BentoFeatures />


        {/* MULTILINGUAL SHOWCASE */}

        <LanguageShowcase />


        {/* REPORTING WORKFLOW */}

        <HowItWorks />


        {/* INTERACTIVE CROP EXPLORER */}

        <CropExplorer />


        {/* STRUCTURED REPORT PREVIEW */}

        <ReportPreview />


        {/* OUTBREAK ESCALATION */}

        <EscalationShowcase />


        {/* AI ARCHITECTURE */}

        <AIArchitecture />


        {/* ACCESSIBILITY */}

        <Accessibility

          largeText={largeText}
          setLargeText={setLargeText}

          highContrast={highContrast}
          setHighContrast={setHighContrast}

          reduceMotion={reduceMotion}
          setReduceMotion={setReduceMotion}

        />


        {/* RESPONSIBLE AI */}

        <ResponsibleAI />


        {/* QUESTIONS */}

        <FAQ />


        {/* 14 / MEET THE TEAM */}

        <Team />


        {/* FINAL CALL TO ACTION */}

        <CTA startPath={startPath} />

      </main>


      {/* WEBSITE FOOTER */}

      <Footer />

    </div>
  );
}
