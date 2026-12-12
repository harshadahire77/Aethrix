
import { useEffect, useRef, useState } from 'react';
import { AudioLines } from 'lucide-react';

import './HeroAnimation.css';

const VIDEO =
  `${import.meta.env.BASE_URL}media/plant-growth.mp4`;

const POSTER =
  `${import.meta.env.BASE_URL}media/plant-growth-poster.webp`;

export default function HeroAnimation({
  reduceMotion = false
}) {

  const videoRef = useRef(null);

  const [failed, setFailed] = useState(false);

  const [systemReduced, setSystemReduced] = useState(
    () => window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
  );

  const [saveData] = useState(
    () => navigator.connection?.saveData === true
  );

  const showVideo =
    !reduceMotion &&
    !systemReduced &&
    !saveData &&
    !failed;

  // Respect system accessibility preferences.
  useEffect(() => {

    const media = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    const update = () =>
      setSystemReduced(media.matches);

    update();

    media.addEventListener('change', update);

    return () =>
      media.removeEventListener('change', update);

  }, []);

  // Automatic video playback.
  useEffect(() => {

    if (!showVideo) return;

    const video = videoRef.current;

    if (!video) return;

    video.play().catch(() => {
      setFailed(true);
    });

    return () => video.pause();

  }, [showVideo]);

  return (

    <div className="ax-hero-art ax-growth-art">

      {/* Static fallback image */}

      <img
        className="ax-growth-media"
        src={POSTER}
        width="716"
        height="534"
        alt="Green plant growing in fertile soil"
      />

      {/* Automatic looping animation */}

      {showVideo && (

        <video
          ref={videoRef}
          className="ax-growth-media ax-growth-video"
          src={VIDEO}
          poster={POSTER}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          onError={() => setFailed(true)}
        />

      )}

      {/* Project label */}

      <div className="ax-art-caption">
        Aethrix · PS1 Agriculture
      </div>

      {/* Floating information card */}

      <div className="ax-art-card">

        <span>
          <AudioLines
            size={22}
            aria-hidden="true"
          />
        </span>

        <div>

          <strong>
            From growth to intelligence
          </strong>

          <small>
            Illustrative AI animation
          </small>

        </div>

      </div>

    </div>

  );

}
