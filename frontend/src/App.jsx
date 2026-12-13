
import { lazy, Suspense } from 'react';

import {
  Routes,
  Route,
  Navigate,
  Link,
  useLocation
} from 'react-router-dom';

import { useAuth } from '@clerk/react';

import {
  Sprout,
  LoaderCircle,
  ArrowLeft,
  Home
} from 'lucide-react';

import ProtectedRoute from './routes/ProtectedRoute.jsx';

import './App.css';


// ==========================================
// PUBLIC PAGES
// ==========================================

const Landing = lazy(() =>
  import('./pages/public/Landing.jsx')
);

const About = lazy(() =>
  import('./pages/public/About.jsx')
);

const Privacy = lazy(() =>
  import('./pages/public/Privacy.jsx')
);


// ==========================================
// AUTHENTICATION PAGES
// ==========================================

const SignIn = lazy(() =>
  import('./pages/auth/SignIn.jsx')
);

const SignUp = lazy(() =>
  import('./pages/auth/SignUp.jsx')
);


// ==========================================
// PROTECTED PAGES
// ==========================================

const Dashboard = lazy(() =>
  import('./pages/dashboard/Dashboard.jsx')
);


// ==========================================
// PAGE LOADING COMPONENT
// ==========================================

function PageLoader() {
  return (
    <div
      className="auth-loader"
      role="status"
      aria-live="polite"
    >
      <div className="auth-loader-content">

        <div className="auth-loader-logo">
          <Sprout size={34} />
        </div>

        <h1>AETHRIX</h1>

        <p className="auth-loader-tagline">
          Voice for the field
        </p>

        <LoaderCircle
          size={28}
          className="auth-loader-spinner"
          aria-hidden="true"
        />

        <p className="auth-loader-message">
          Loading your experience...
        </p>

      </div>
    </div>
  );
}


// ==========================================
// SAFE AUTHENTICATION REDIRECTS
// ==========================================

const AUTH_REDIRECTS = new Map([
  ['/dashboard', '/dashboard'],

  ['/assistant', '/dashboard?view=voice'],

  ['/reports', '/dashboard?view=reports'],

  ['/dashboard?view=voice', '/dashboard?view=voice'],

  ['/dashboard?view=reports', '/dashboard?view=reports'],

  ['/profile', '/profile']
]);


// ==========================================
// PUBLIC ONLY ROUTE
// ==========================================

function PublicOnlyRoute({ children }) {

  const { isLoaded, isSignedIn } = useAuth();

  const location = useLocation();

  // Wait for Clerk to initialize.

  if (!isLoaded) {
    return <PageLoader />;
  }

  // Redirect authenticated users.

  if (isSignedIn) {

    const from = location.state?.from;

    const requestedPath =
      typeof from === 'string'
        ? from
        : from?.pathname
          ? `${from.pathname}${from.search || ''}`
          : '/dashboard';

    const safeRedirect =
      AUTH_REDIRECTS.get(requestedPath) ||
      '/dashboard';

    return (
      <Navigate
        to={safeRedirect}
        replace
      />
    );
  }

  return children;

}


// ==========================================
// UPCOMING FEATURE PAGE
// ==========================================

function UpcomingPage({ title, description }) {
  return (
    <main
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        padding: '24px',
        background: '#f7f6ef'
      }}
    >

      <section
        style={{
          width: '100%',
          maxWidth: '520px',
          padding: '36px',
          background: '#fffefa',
          border: '1px solid #dfe3d8',
          borderRadius: '20px',
          textAlign: 'center',
          boxShadow: '0 8px 30px rgba(35, 75, 53, 0.05)'
        }}
      >

        <Sprout
          size={48}
          color="#234b35"
        />

        <h1
          style={{
            marginTop: '20px',
            color: '#234b35'
          }}
        >
          {title}
        </h1>

        <p
          style={{
            margin: '16px 0 24px',
            color: '#68766b',
            lineHeight: 1.8
          }}
        >
          {description}
        </p>

        <Link
          to="/dashboard"
          className="primary"
        >
          <ArrowLeft size={18} />
          Back to dashboard
        </Link>

      </section>

    </main>
  );
}


// ==========================================
// 404 — PAGE NOT FOUND
// ==========================================

function NotFound() {
  return (
    <main
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        background: '#f7f6ef',
        padding: '24px',
        textAlign: 'center'
      }}
    >

      <div style={{ maxWidth: '500px' }}>

        <Sprout
          size={58}
          color="#234b35"
        />

        <h1
          style={{
            fontSize: 'clamp(72px, 15vw, 100px)',
            lineHeight: 1.2,
            color: '#234b35'
          }}
        >
          404
        </h1>

        <h2
          style={{
            color: '#193a29',
            marginBottom: '14px'
          }}
        >
          Page not found
        </h2>

        <p
          style={{
            color: '#68766b',
            marginBottom: '28px'
          }}
        >
          The page you are looking for does not
          exist or may have been moved.
        </p>

        <Link
          to="/"
          className="primary"
        >
          <Home size={18} />
          Back to home
        </Link>

      </div>

    </main>
  );
}


// ==========================================
// MAIN APPLICATION ROUTER
// ==========================================

function App() {

  return (

    <Suspense fallback={<PageLoader />}>

      <Routes>

        {/* ==================================
            PUBLIC ROUTES
        ================================== */}

        <Route
          path="/"
          element={<Landing />}
        />

        <Route
          path="/about"
          element={<About />}
        />

        <Route
          path="/privacy"
          element={<Privacy />}
        />


        {/* ==================================
            SIGN-IN ROUTE
        ================================== */}

        <Route
          path="/sign-in/*"
          element={
            <PublicOnlyRoute>
              <SignIn />
            </PublicOnlyRoute>
          }
        />


        {/* ==================================
            SIGN-UP ROUTE
        ================================== */}

        <Route
          path="/sign-up/*"
          element={
            <PublicOnlyRoute>
              <SignUp />
            </PublicOnlyRoute>
          }
        />


        {/* ==================================
            FARMER DASHBOARD
        ================================== */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />


        {/* ==================================
            VOICE ASSISTANT REDIRECT
        ================================== */}

        <Route
          path="/assistant"
          element={
            <Navigate
              to="/dashboard?view=voice"
              replace
            />
          }
        />


        {/* ==================================
            CROP REPORT HISTORY REDIRECT
        ================================== */}

        <Route
          path="/reports"
          element={
            <Navigate
              to="/dashboard?view=reports"
              replace
            />
          }
        />


        {/* ==================================
            INDIVIDUAL REPORT REDIRECT
        ================================== */}

        <Route
          path="/reports/:id"
          element={
            <Navigate
              to="/dashboard?view=reports"
              replace
            />
          }
        />


        {/* ==================================
            USER PROFILE
        ================================== */}

        <Route
          path="/profile"
          element={
            <ProtectedRoute>

              <UpcomingPage
                title="Account settings"
                description="Manage your account using the account settings available in your dashboard."
              />

            </ProtectedRoute>
          }
        />


        {/* ==================================
            LOGIN AND REGISTER ALIASES
        ================================== */}

        <Route
          path="/login"
          element={
            <Navigate
              to="/sign-in"
              replace
            />
          }
        />

        <Route
          path="/register"
          element={
            <Navigate
              to="/sign-up"
              replace
            />
          }
        />


        {/* ==================================
            404 FALLBACK ROUTE
        ================================== */}

        <Route
          path="*"
          element={<NotFound />}
        />

      </Routes>

    </Suspense>

  );

}

export default App;
