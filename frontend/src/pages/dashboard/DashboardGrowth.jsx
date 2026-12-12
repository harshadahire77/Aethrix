
import { useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';

import './DashboardGrowth.css';

const ANIMATION =
  `${import.meta.env.BASE_URL}media/dashboard-growth.gif`;

export default function DashboardGrowth() {

  const [failed, setFailed] = useState(false);

  const [reduceMotion, setReduceMotion] = useState(
    () => window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
  );

  useEffect(() => {

    const media = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    const update = () =>
      setReduceMotion(media.matches);

    media.addEventListener('change', update);

    return () =>
      media.removeEventListener('change', update);

  }, []);

  return (
    <div className="db-growth-art">

      {!failed && !reduceMotion ? (

        <img
          className="db-growth-animation"
          src={ANIMATION}
          alt="Cinematic seed planting, watering and plant growth"
          decoding="async"
          onError={() => setFailed(true)}
        />

      ) : (

        <div className="db-growth-fallback">

          <Sprout size={65} />

          <span>Every seed begins a journey.</span>

        </div>

      )}

      <div
        className="db-growth-overlay"
        aria-hidden="true"
      />

    </div>
  );
}
