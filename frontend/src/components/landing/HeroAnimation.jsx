
import { useEffect, useRef, useState } from "react";
import { AudioLines, Sprout } from "lucide-react";

import "./HeroAnimation.css";

// ==========================================
// MEDIA CONFIGURATION
// ==========================================

const BASE_URL = import.meta.env.BASE_URL;

const VIDEO_SRC =
  `${BASE_URL}media/plant-growth-fast.mp4`;

const POSTER_SRC =
  `${BASE_URL}media/plant-growth-poster.jpg`;

// ==========================================
// HERO ANIMATION
// ==========================================

export default function HeroAnimation({
  reduceMotion = false,
}) {
  const videoRef = useRef(null);

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  // ========================================
  // AUTOMATIC VIDEO PLAYBACK
  // ========================================

  useEffect(() => {
    const video = videoRef.current;

    if (!video || reduceMotion || failed) return;

    let active = true;

    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.playbackRate = 1;

    async function startPlayback() {
      try {
        await video.play();

        if (active) {
          setReady(true);
        }
      } catch (error) {
        if (
          active &&
          error.name !== "AbortError"
        ) {
          console.warn(
            "Aethrix video playback:",
            error.message
          );
        }
      }
    }

    function handlePlaying() {
      if (active) {
        setReady(true);
      }
    }

    function handleVisibility() {
      if (!document.hidden && video.paused) {
        startPlayback();
      }
    }

    video.addEventListener(
      "canplay",
      startPlayback
    );

    video.addEventListener(
      "playing",
      handlePlaying
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    startPlayback();

    return () => {
      active = false;

      video.removeEventListener(
        "canplay",
        startPlayback
      );

      video.removeEventListener(
        "playing",
        handlePlaying
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );

      video.pause();
    };
  }, [reduceMotion, failed]);

  return (
    <div className="ax-hero-art ha-container">

      {/* EMERGENCY FALLBACK */}

      <div
        className="ha-fallback"
        aria-hidden="true"
      >
        <div className="ha-sun" />

        <div className="ha-hill ha-hill-back" />

        <div className="ha-hill ha-hill-front" />

        <div className="ha-plant">
          <Sprout strokeWidth={1.2} />
        </div>
      </div>

      {/* FIRST VIDEO FRAME */}

      {!posterFailed && (
        <img
          className="ha-poster"
          src={POSTER_SRC}
          alt="Green plant growing in fertile soil"
          width={716}
          height={534}
          loading="eager"
          fetchPriority="high"
          onError={() => {
            setPosterFailed(true);
          }}
        />
      )}

      {/* CONTINUOUS VIDEO PLAYBACK */}

      {!failed && !reduceMotion && (
        <video
          ref={videoRef}
          className={`ha-video ${
            ready ? "ha-visible" : ""
          }`}
          src={VIDEO_SRC}
          poster={POSTER_SRC}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          aria-label="Plant growth animation"
          onPlaying={() => {
            setReady(true);
          }}
          onError={() => {
            setReady(false);
            setFailed(true);

            console.error(
              "Aethrix hero video could not load."
            );
          }}
        />
      )}

      {/* PROJECT LABEL */}

      <div className="ha-caption">
        Aethrix · PS1 Agriculture
      </div>

      {/* FLOATING INFORMATION CARD */}

      <div className="ha-info-card">

        <span className="ha-audio-icon">
          <AudioLines size={25} />
        </span>

        <div className="ha-info-content">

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
