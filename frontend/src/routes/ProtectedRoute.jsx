
import { useAuth } from '@clerk/react';
import { Navigate, useLocation } from 'react-router-dom';
import { Sprout, LoaderCircle } from 'lucide-react';

import './ProtectedRoute.css';

function ProtectedRoute({ children }) {
  const { isLoaded, isSignedIn } = useAuth();
  const location = useLocation();

  if (!isLoaded) {
    return (
      <div className="auth-loader" role="status">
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
          />

          <p className="auth-loader-message">
            Verifying your session...
          </p>

        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <Navigate
        to="/sign-in"
        replace
        state={{
          from: location.pathname + location.search
        }}
      />
    );
  }

  return children;
}

export default ProtectedRoute;
