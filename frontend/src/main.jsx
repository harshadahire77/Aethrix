import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { ClerkProvider } from '@clerk/react';

import {
  BrowserRouter,
  useNavigate
} from 'react-router-dom';

import App from './App.jsx';
import './index.css';


// ==========================================
// AETHRIX — ENVIRONMENT CONFIGURATION
// ==========================================

const PUBLISHABLE_KEY =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim();


// ==========================================
// ENVIRONMENT VALIDATION
// ==========================================

if (!PUBLISHABLE_KEY) {
  throw new Error(
    'Missing VITE_CLERK_PUBLISHABLE_KEY. Please add your Clerk Publishable Key to frontend/.env.local.'
  );
}


// ==========================================
// CLERK PRODUCTION PROXY CONFIGURATION
// ==========================================

const IS_CLERK_PRODUCTION =
  PUBLISHABLE_KEY.startsWith('pk_live_');

const PROXY_URL = IS_CLERK_PRODUCTION
  ? import.meta.env.VITE_CLERK_PROXY_URL?.trim() || undefined
  : undefined;


// ==========================================
// CLERK APPEARANCE CONFIGURATION
// ==========================================

const clerkAppearance = {

  variables: {

    // Primary brand colors
    colorPrimary: '#234b35',

    colorPrimaryForeground: '#fffefa',

    // Background colors
    colorBackground: '#fffefa',

    colorInput: '#f7f6ef',

    colorMuted: '#eaf0e4',

    // Text colors
    colorForeground: '#22382a',

    colorInputForeground: '#22382a',

    colorMutedForeground: '#68766b',

    // Status colors
    colorDanger: '#a13c32',

    colorSuccess: '#356347',

    colorWarning: '#b48732',

    // Borders
    colorBorder: '#dfe3d8',

    borderRadius: '10px',

    // Typography
    fontFamily:
      'Inter, "Noto Sans", system-ui, sans-serif',

    fontSize: '14px'

  }

};


// ==========================================
// AETHRIX ROOT PROVIDER
// ==========================================

function RootProvider() {

  const navigate = useNavigate();

  return (

    <ClerkProvider

      // ====================================
      // CLERK AUTHENTICATION CONFIGURATION
      // ====================================

      publishableKey={PUBLISHABLE_KEY}

      proxyUrl={PROXY_URL}


      // ====================================
      // REACT ROUTER INTEGRATION
      // ====================================

      routerPush={(to) =>
        navigate(to)
      }

      routerReplace={(to) =>
        navigate(to, {
          replace: true
        })
      }


      // ====================================
      // AUTHENTICATION ROUTES
      // ====================================

      signInUrl="/sign-in"

      signUpUrl="/sign-up"


      // ====================================
      // AUTHENTICATION REDIRECTS
      // ====================================

      signInFallbackRedirectUrl="/dashboard"

      signUpFallbackRedirectUrl="/dashboard"

      afterSignOutUrl="/"


      // ====================================
      // AETHRIX BRAND THEME
      // ====================================

      appearance={clerkAppearance}

    >

      <App />

    </ClerkProvider>

  );

}


// ==========================================
// REACT ROOT ELEMENT
// ==========================================

const rootElement =
  document.getElementById('root');

if (!rootElement) {
  throw new Error(
    'Root element not found. Please check index.html.'
  );
}


// ==========================================
// APPLICATION ENTRY POINT
// ==========================================

createRoot(rootElement).render(

  <StrictMode>

    <BrowserRouter>

      <RootProvider />

    </BrowserRouter>

  </StrictMode>

);
