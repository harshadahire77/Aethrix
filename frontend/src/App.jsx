
import { useEffect, useRef, useState } from 'react';

import {
  ArrowDownToLine,
  ArrowRight,
  AudioLines,
  Check,
  ChevronDown,
  CircleAlert,
  ClipboardList,
  Globe2,
  Leaf,
  Mic,
  RotateCcw,
  ShieldCheck,
  Sprout,
  Square,
  Volume2
} from 'lucide-react';

import './App.css';


// ==========================================
// CONFIGURATION
// ==========================================

const VOICE_URL = import.meta.env.VITE_VOICE_WS_URL || '';

const LANGUAGES = [
  ['en', 'English'],
  ['hi', 'हिन्दी'],
  ['mr', 'मराठी'],
  ['bn', 'বাংলা'],
  ['gu', 'ગુજરાતી'],
  ['kn', 'ಕನ್ನಡ'],
  ['ml', 'മലയാളം'],
  ['pa', 'ਪੰਜਾਬੀ'],
  ['ta', 'தமிழ்'],
  ['te', 'తెలుగు']
];

const EMPTY = {
  crop: null,
  sowing_date: null,
  growth_stage: null,
  symptoms: [],
  affected_area: null,
  duration: null,
  escalation_required: null,
  escalation_reasons: [],
  confirmed_by_farmer: false,
  status: 'draft'
};

const FIELDS = [
  ['crop', 'Crop'],
  ['sowing_date', 'Sowing date'],
  ['growth_stage', 'Growth stage'],
  ['symptoms', 'Symptoms'],
  ['affected_area', 'Area affected'],
  ['duration', 'Since when']
];


// ==========================================
// SYNTHETIC MULTILINGUAL DEMONSTRATION
// ==========================================

const EXAMPLES = {

  en: {
    first: 'My cotton crop is flowering. I sowed it on 10 October 2026. Leaves across the whole two-acre plot are turning yellow, for four days.',

    correction: 'No, five acres, not two.',

    confirm: 'Yes, the report is correct.',

    reply: 'Cotton, sown on 10 October 2026, flowering stage, widespread leaf yellowing across two acres for four days. Contact your local agriculture officer now. Is this report correct?',

    corrected: 'Corrected to five acres. The other details are unchanged. Contact your local agriculture officer now. Is the updated report correct?',

    saved: 'Synthetic report confirmed in this session.'
  },

  hi: {
    first: 'मेरी कपास की फसल में फूल आ रहे हैं। 10 अक्टूबर 2026 को बुवाई की थी। पूरे दो एकड़ में चार दिनों से पत्ते पीले पड़ रहे हैं।',

    correction: 'नहीं, दो नहीं, पाँच एकड़।',

    confirm: 'हाँ, रिपोर्ट सही है।',

    reply: 'कपास, 10 अक्टूबर 2026 की बुवाई, फूल आने की अवस्था, चार दिनों से पूरे दो एकड़ में पत्ते पीले हैं। स्थानीय कृषि अधिकारी से अभी संपर्क करें। क्या रिपोर्ट सही है?',

    corrected: 'क्षेत्रफल पाँच एकड़ कर दिया है। बाकी जानकारी वही है। स्थानीय कृषि अधिकारी से अभी संपर्क करें। क्या रिपोर्ट सही है?',

    saved: 'काल्पनिक रिपोर्ट इस सत्र में पुष्टि की गई है।'
  },

  mr: {
    first: 'माझ्या कापसाला फुले आली आहेत. 10 ऑक्टोबर 2026 रोजी पेरणी केली. गेल्या चार दिवसांपासून संपूर्ण दोन एकरात पाने पिवळी पडत आहेत.',

    correction: 'नाही, दोन नाही, पाच एकर.',

    confirm: 'हो, अहवाल बरोबर आहे.',

    reply: 'कापूस, 10 ऑक्टोबर 2026 रोजी पेरणी, फुलोरा अवस्था, चार दिवसांपासून संपूर्ण दोन एकरात पाने पिवळी पडत आहेत. स्थानिक कृषी अधिकाऱ्यांशी त्वरित संपर्क साधा. अहवाल बरोबर आहे का?',

    corrected: 'क्षेत्रफळ पाच एकर केले आहे. बाकी माहिती तशीच आहे. स्थानिक कृषी अधिकाऱ्यांशी त्वरित संपर्क साधा. सुधारित अहवाल बरोबर आहे का?',

    saved: 'काल्पनिक अहवालाची या सत्रात पुष्टी झाली आहे.'
  }

};


// ==========================================
// UTILITY FUNCTIONS
// ==========================================

const display = (v) => {

  if (Array.isArray(v)) {
    return v.join(', ') || 'Not provided';
  }

  if (v && typeof v === 'object') {
    return `${v.value ?? ''} ${v.unit ?? ''}`.trim()
      || 'Not provided';
  }

  return v ?? 'Not provided';

};


const present = (v) => {

  if (Array.isArray(v)) {
    return v.length > 0;
  }

  if (v && typeof v === 'object') {
    return v.value != null && !!v.unit;
  }

  return v != null && String(v).trim() !== '';

};


function validReport(r) {

  return (

    r &&

    typeof r === 'object' &&

    FIELDS.every(([key]) =>
      Object.hasOwn(r, key)
    ) &&

    Array.isArray(r.symptoms) &&

    r.symptoms.every(x =>
      typeof x === 'string'
    ) &&

    [true, false, null].includes(
      r.escalation_required
    ) &&

    Array.isArray(r.escalation_reasons) &&

    r.escalation_reasons.every(x =>
      typeof x === 'string'
    ) &&

    typeof r.confirmed_by_farmer === 'boolean'

  );

}


// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {

  const [mode, setMode] = useState('demo');

  const [language, setLanguage] = useState('en');

  const [report, setReport] = useState(EMPTY);

  const [messages, setMessages] = useState([]);

  const [partial, setPartial] = useState('');

  const [status, setStatus] = useState('idle');

  const [error, setError] = useState('');

  const [step, setStep] = useState(0);

  const [lastReply, setLastReply] = useState('');

  const [audioData, setAudioData] = useState(null);


  // ========================================
  // REFERENCES
  // ========================================

  const session = useRef(null);

  const socket = useRef(null);

  const recorder = useRef(null);

  const stream = useRef(null);

  const timer = useRef(null);

  const generation = useRef(0);

  const player = useRef(null);


  // ========================================
  // DERIVED STATE
  // ========================================

  const busy = [
    'connecting',
    'recording',
    'processing'
  ].includes(status);

  const count = FIELDS.filter(
    ([k]) => present(report[k])
  ).length;

  const sample = EXAMPLES[language] || EXAMPLES.en;

  const confirmed =
    report.confirmed_by_farmer &&
    report.status === 'confirmed';


  // ========================================
  // CLEANUP
  // ========================================

  function cleanup() {

    clearTimeout(timer.current);

    if (
      recorder.current &&
      recorder.current.state !== 'inactive'
    ) {

      recorder.current.ondataavailable = null;

      recorder.current.onstop = null;

      recorder.current.stop();

    }

    recorder.current = null;

    stream.current?.getTracks().forEach(
      track => track.stop()
    );

    stream.current = null;

    if (socket.current) {

      socket.current.onclose = null;

      socket.current.onerror = null;

      socket.current.onmessage = null;

      socket.current.close();

      socket.current = null;

    }

  }


  function stopPlayback() {

    window.speechSynthesis?.cancel();

    player.current?.pause();

    player.current = null;

  }


  useEffect(() => {

    return () => {

      generation.current++;

      cleanup();

      stopPlayback();

    };

  }, []);


  // ========================================
  // RESET CONVERSATION
  // ========================================

  function reset(
    nextMode = mode,
    nextLanguage = language
  ) {

    generation.current++;

    cleanup();

    stopPlayback();

    session.current = null;

    setMode(nextMode);

    setLanguage(nextLanguage);

    setReport(EMPTY);

    setMessages([]);

    setPartial('');

    setStatus('idle');

    setError('');

    setStep(0);

    setLastReply('');

    setAudioData(null);

  }


  // ========================================
  // CONVERSATION MESSAGES
  // ========================================

  function append(transcript, reply) {

    setMessages(old => [

      ...old,

      ...(transcript
        ? [{ role: 'farmer', text: transcript }]
        : []),

      ...(reply
        ? [{ role: 'assistant', text: reply }]
        : [])

    ]);

    setLastReply(reply || '');

  }


  // ========================================
  // SYNTHETIC DEMO WORKFLOW
  // ========================================

  function demoTurn() {

    if (step === 0) {

      setReport({

        crop: 'Cotton',

        sowing_date: '2026-10-10',

        growth_stage: 'Flowering',

        symptoms: [
          'Leaves yellowing across the whole plot'
        ],

        affected_area: {
          value: 2,
          unit: 'acre'
        },

        duration: {
          value: 4,
          unit: 'day'
        },

        escalation_required: true,

        escalation_reasons: [
          'Whole-plot leaf yellowing (challenge example; guideline validation pending)'
        ],

        confirmed_by_farmer: false,

        status: 'draft'

      });

      append(
        sample.first,
        sample.reply
      );

      setStep(1);

    } else if (step === 1) {

      setReport(old => ({

        ...old,

        affected_area: {
          value: 5,
          unit: 'acre'
        }

      }));

      append(
        sample.correction,
        sample.corrected
      );

      setStep(2);

    } else if (step === 2) {

      setReport(old => ({

        ...old,

        confirmed_by_farmer: true,

        status: 'confirmed'

      }));

      append(
        sample.confirm,
        sample.saved
      );

      setStep(3);

    }

  }


  // ========================================
  // ERROR HANDLING
  // ========================================

  function fail(message) {

    generation.current++;

    cleanup();

    setPartial('');

    setError(message);

    setStatus('idle');

  }


  // ========================================
  // FINISH AUDIO RECORDING
  // ========================================

  function finish() {

    if (
      recorder.current?.state === 'recording'
    ) {

      clearTimeout(timer.current);

      setStatus('processing');

      recorder.current.stop();

    }

  }


  // ========================================
  // LIVE MICROPHONE AND WEBSOCKET
  // ========================================

  async function start() {

    if (

      !VOICE_URL ||

      !navigator.mediaDevices?.getUserMedia ||

      !window.MediaRecorder

    ) {

      setError(
        'Live voice is not configured, or your browser does not support microphone recording. Use HTTPS or localhost.'
      );

      return;

    }

    stopPlayback();

    setError('');

    setPartial('');

    setAudioData(null);

    setStatus('connecting');

    const run = ++generation.current;

    try {

      const url = new URL(VOICE_URL);

      if (

        !['ws:', 'wss:'].includes(url.protocol) ||

        (
          location.protocol === 'https:' &&
          url.protocol !== 'wss:'
        )

      ) {

        throw Error(
          'Use a valid secure WebSocket URL.'
        );

      }


      // Request microphone access.

      const media =
        await navigator.mediaDevices.getUserMedia({

          audio: {

            echoCancellation: true,

            noiseSuppression: true,

            channelCount: 1

          }

        });


      if (run !== generation.current) {

        media.getTracks().forEach(
          track => track.stop()
        );

        return;

      }

      stream.current = media;


      // Choose a browser-supported audio format.

      const preferred = [

        'audio/webm;codecs=opus',

        'audio/ogg;codecs=opus',

        'audio/mp4'

      ].find(type =>
        MediaRecorder.isTypeSupported(type)
      );


      const rec = new MediaRecorder(

        media,

        preferred
          ? { mimeType: preferred }
          : undefined

      );

      recorder.current = rec;


      // Connect to Aethrix backend.

      const ws = new WebSocket(url);

      socket.current = ws;

      timer.current = setTimeout(() => {

        if (run === generation.current) {

          fail(
            'Voice server connection timed out.'
          );

        }

      }, 15000);


      // WebSocket connection opened.

      ws.onopen = () => {

        if (run !== generation.current) return;

        clearTimeout(timer.current);

        ws.send(JSON.stringify({

          type: 'start',

          session_id: session.current,

          language,

          mime_type: rec.mimeType

        }));


        // Stream audio chunks.

        rec.ondataavailable = e => {

          if (

            run !== generation.current ||

            ws.readyState !== WebSocket.OPEN ||

            !e.data.size

          ) return;

          if (ws.bufferedAmount > 2_000_000) {

            fail(
              'Connection is too slow. Please retry.'
            );

            return;

          }

          ws.send(e.data);

        };


        // Recording finished.

        rec.onstop = () => {

          if (run !== generation.current) return;

          media.getTracks().forEach(
            track => track.stop()
          );

          stream.current = null;

          if (ws.readyState !== WebSocket.OPEN) {

            fail(
              'Voice connection was lost.'
            );

            return;

          }

          ws.send(JSON.stringify({
            type: 'end'
          }));

          timer.current = setTimeout(() => {

            if (run === generation.current) {

              fail(
                'Voice processing timed out. Please retry.'
              );

            }

          }, 45000);

        };


        rec.onerror = () => {

          if (run === generation.current) {

            fail(
              'Audio recording failed.'
            );

          }

        };


        try {

          rec.start(250);

          setStatus('recording');

          timer.current = setTimeout(
            finish,
            60000
          );

        } catch {

          fail(
            'Microphone recording could not start.'
          );

        }

      };


      // ====================================
      // RECEIVE TRANSCRIPTION AND REPORT
      // ====================================

      ws.onmessage = e => {

        if (run !== generation.current) return;

        try {

          const data = JSON.parse(e.data);


          // Receive partial transcription.

          if (

            data.type === 'partial' &&

            typeof data.text === 'string'

          ) {

            setPartial(data.text);

          }


          // Receive final conversation turn.

          else if (data.type === 'turn') {

            if (

              typeof data.session_id !== 'string' ||

              typeof data.transcript !== 'string' ||

              typeof data.reply !== 'string' ||

              !validReport(data.report)

            ) {

              throw Error(
                'Invalid voice response'
              );

            }

            session.current = data.session_id;

            setReport(data.report);

            append(
              data.transcript,
              data.reply
            );

            setPartial('');


            // Play returned Gnani TTS audio.

            const audio = data.audio_base64;

            if (

              typeof audio === 'string' &&

              audio.length < 10_000_000 &&

              [
                'audio/mpeg',
                'audio/wav',
                'audio/ogg',
                'audio/mp4',
                'audio/webm'
              ].includes(data.audio_mime)

            ) {

              const src =
                `data:${data.audio_mime};base64,${audio}`;

              setAudioData(src);

              player.current = new Audio(src);

              player.current.play().catch(() => {});

            }

            cleanup();

            setStatus('idle');

          }


          // Backend error.

          else if (data.type === 'error') {

            fail(
              'Voice service reported an error. Please retry.'
            );

          }

        } catch {

          fail(
            'Voice server returned an invalid response.'
          );

        }

      };


      ws.onerror = () => {

        if (run === generation.current) {

          fail(
            'Could not connect to the voice backend.'
          );

        }

      };


      ws.onclose = () => {

        if (run === generation.current) {

          fail(
            'Voice connection closed before a report arrived.'
          );

        }

      };

    } catch (e) {

      if (run === generation.current) {

        fail(
          e.message || 'Microphone permission denied.'
        );

      }

    }

  }


  // ========================================
  // REPORT VOICE READ-BACK
  // ========================================

  async function readBack() {

    setError('');

    stopPlayback();

    if (mode === 'demo') {

      if (!window.speechSynthesis) {

        setError(
          'Browser speech playback is unavailable. Read-back text is shown below.'
        );

        return;

      }

      const utterance =
        new SpeechSynthesisUtterance(lastReply);

      utterance.lang = {

        en: 'en-IN',

        hi: 'hi-IN',

        mr: 'mr-IN'

      }[language] || 'en-IN';

      window.speechSynthesis.speak(
        utterance
      );

    } else if (audioData) {

      try {

        player.current = new Audio(
          audioData
        );

        await player.current.play();

      } catch {

        setError(
          'Could not play the returned voice audio.'
        );

      }

    } else {

      setError(
        'No Gnani audio was returned for this turn.'
      );

    }

  }


  // ========================================
  // EXPORT CONFIRMED REPORT
  // ========================================

  function download() {

    if (!confirmed) return;

    const blob = new Blob(

      [
        JSON.stringify(
          { ...report, language, mode },
          null,
          2
        )
      ],

      {
        type: 'application/json'
      }

    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');

    a.href = url;

    a.download = 'aethrix-crop-report.json';

    a.click();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );

  }


  // ========================================
  // USER INTERFACE
  // ========================================

  return (

    <div className="app">


      {/* ==================================
          HEADER
      ================================== */}

      <header className="header">

        <a className="brand" href="#top">

          <span className="brand-mark">

            <Sprout size={27} />

          </span>

          <span>

            AETHRIX

            <small>
              VOICE FOR THE FIELD
            </small>

          </span>

        </a>

        <nav>

          <a href="#assistant">
            Voice assistant
          </a>

          <a href="#report">
            Field report
          </a>

        </nav>

        <span className="project-label">

          <Leaf size={16} />

          PS1 · Agriculture

        </span>

      </header>


      <main id="top">


        {/* ================================
            HERO SECTION
        ================================ */}

        <section className="intro">

          <div className="intro-copy">

            <div className="eyebrow">

              <span />

              FIELD REPORTING, MADE SIMPLE

            </div>

            <h1>

              Every field has

              <br className="desktop-break" />

              {' '}a story. <em>Speak yours.</em>

            </h1>

            <p>

              Describe a crop problem in your own
              language. Build a field report,
              review it aloud and know when to
              contact an agriculture officer.

            </p>

            <a
              className="primary"
              href="#assistant"
            >

              Start a field report

              <ArrowRight size={18} />

            </a>

          </div>


          {/* AGRICULTURAL ILLUSTRATION */}

          <div
            className="intro-art"
            aria-hidden="true"
          >

            <svg
              viewBox="0 0 400 230"
              fill="none"
            >

              <circle
                cx="303"
                cy="57"
                r="31"
                fill="#f4d99a"
              />

              <path
                d="M0 140 Q105 28 205 132 Q305 30 400 111 V230 H0Z"
                fill="#9baa78"
              />

              <path
                d="M0 151 Q98 95 200 151 T400 140 V230 H0Z"
                fill="#648659"
              />

              <path
                d="M0 172 Q145 106 400 184 V230 H0Z"
                fill="#355e42"
              />

              <path
                d="M0 204 Q130 142 400 216"
                stroke="#b6c18e"
                strokeWidth="2"
              />

              <path
                d="M0 226 Q120 165 270 230M116 230 Q235 171 400 225"
                stroke="#b6c18e"
                strokeWidth="2"
              />

              <path
                d="M203 166 V83 M203 117 Q158 115 154 83 Q191 78 203 117 M203 98 Q210 61 252 58 Q249 93 203 98"
                stroke="#faf4dc"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

            </svg>

            <div className="art-note">

              <AudioLines size={19} />

              Your voice. A clearer report.

            </div>

          </div>

        </section>


        {/* ================================
            VOICE ASSISTANT WORKSPACE
        ================================ */}

        <section
          className="workspace"
          id="assistant"
        >

          <div className="section-title">

            <div>

              <div className="eyebrow">

                01 / FIELD ASSISTANT

              </div>

              <h2>

                Tell us what's happening

              </h2>

            </div>


            {/* DEMO / LIVE MODE */}

            <div
              className="mode-switch"
              aria-label="Application mode"
            >

              <button

                className={
                  mode === 'demo' ? 'selected' : ''
                }

                disabled={busy}

                onClick={() =>
                  reset(
                    'demo',
                    EXAMPLES[language]
                      ? language
                      : 'en'
                  )
                }

              >

                Synthetic demo

              </button>

              <button

                className={
                  mode === 'live' ? 'selected' : ''
                }

                disabled={busy}

                onClick={() =>
                  reset('live')
                }

              >

                Live voice

              </button>

            </div>

          </div>


          {/* PRIVACY NOTICE */}

          <div className="notice">

            <ShieldCheck size={20} />

            <span>

              {mode === 'demo'

                ? 'Synthetic demo: sample conversations and preset report data. Browser read-back is not Gnani TTS.'

                : 'Live mode: use synthetic test data only. Audio is sent to the configured server; do not speak private details.'

              }

            </span>

          </div>


          {/* IMMEDIATE ESCALATION ALERT */}

          {report.escalation_required === true && (

            <div
              className="escalation urgent immediate-alert"
              role="alert"
            >

              <CircleAlert size={24} />

              <div>

                <h4>

                  Contact your local agriculture
                  officer now

                </h4>

                <p>

                  An outbreak warning sign has been
                  reported. Do not wait for the
                  report to be complete.

                </p>

              </div>

            </div>

          )}


          <div className="workspace-grid">


            {/* ============================
                VOICE INPUT CARD
            ============================ */}

            <section className="voice-card">

              <div className="card-head">

                <div>

                  <span className="eyebrow">

                    VOICE INPUT

                  </span>

                  <h3>

                    Crop conversation

                  </h3>

                </div>


                {/* LANGUAGE SELECTOR */}

                <label className="language">

                  <Globe2 size={17} />

                  <select

                    aria-label="Spoken language"

                    value={language}

                    disabled={busy}

                    onChange={e =>
                      reset(mode, e.target.value)
                    }

                  >

                    {LANGUAGES.filter(
                      ([code]) =>
                        mode === 'live' ||
                        EXAMPLES[code]
                    ).map(([code, name]) => (

                      <option
                        key={code}
                        value={code}
                      >

                        {name}

                      </option>

                    ))}

                  </select>

                  <ChevronDown size={14} />

                </label>

              </div>


              {/* MICROPHONE AREA */}

              <div className="mic-area">

                <div

                  className={`wave ${
                    status === 'recording'
                      ? 'active'
                      : ''
                  }`}

                  aria-hidden="true"

                >

                  {Array.from(
                    { length: 25 },
                    (_, i) => (

                      <span

                        key={i}

                        style={{

                          height: `${
                            10 +
                            Math.abs(
                              Math.sin(i * 1.32) *
                              Math.cos(i * 0.31)
                            ) * 45
                          }px`

                        }}

                      />

                    )
                  )}

                </div>


                <button

                  className={`mic-button ${
                    status === 'recording'
                      ? 'recording'
                      : ''
                  }`}

                  disabled={

                    mode === 'demo' ||

                    status === 'connecting' ||

                    status === 'processing' ||

                    confirmed ||

                    !VOICE_URL

                  }

                  onClick={

                    status === 'recording'
                      ? finish
                      : start

                  }

                  aria-label={

                    status === 'recording'
                      ? 'Stop recording'
                      : 'Start recording'

                  }

                >

                  {status === 'recording'

                    ? <Square
                        size={29}
                        fill="currentColor"
                      />

                    : <Mic size={34} />

                  }

                </button>


                <strong>

                  {status === 'recording'

                    ? 'Listening — tap to finish'

                    : status === 'connecting'

                    ? 'Connecting microphone…'

                    : status === 'processing'

                    ? 'Preparing report…'

                    : mode === 'demo'

                    ? 'Try a sample conversation'

                    : confirmed

                    ? 'Report confirmed'

                    : 'Tap to speak'

                  }

                </strong>


                <p>

                  {mode === 'demo'

                    ? 'No microphone or external API needed for this demo.'

                    : !VOICE_URL

                    ? 'Live backend is not configured yet.'

                    : 'Speak naturally. Each turn can last up to 60 seconds.'

                  }

                </p>


                {/* SYNTHETIC DEMO BUTTON */}

                {mode === 'demo' && (

                  <button

                    className="primary"

                    disabled={step === 3}

                    onClick={demoTurn}

                  >

                    {[

                      'Load sample description',

                      'Simulate voice correction',

                      'Simulate voice confirmation',

                      'Demo complete'

                    ][step]}

                    <ArrowRight size={16} />

                  </button>

                )}


                {/* CANCEL CURRENT TURN */}

                {busy && (

                  <button

                    className="secondary"

                    onClick={() => {

                      generation.current++;

                      cleanup();

                      setStatus('idle');

                      setPartial('');

                    }}

                  >

                    Cancel turn

                  </button>

                )}

              </div>


              {/* ERROR DISPLAY */}

              {error && (

                <div
                  className="error"
                  role="alert"
                >

                  <CircleAlert size={18} />

                  {error}

                </div>

              )}


              {/* CONVERSATION HEADER */}

              <div className="conversation-head">

                <h3>

                  Conversation

                </h3>

                <button

                  className="text-button"

                  onClick={() => reset()}

                >

                  <RotateCcw size={15} />

                  New report

                </button>

              </div>


              {/* CONVERSATION MESSAGES */}

              <div

                className="messages"

                role="log"

                aria-live="polite"

              >

                {!messages.length && !partial && (

                  <p className="empty">

                    Your transcript and assistant
                    replies will appear here.

                  </p>

                )}


                {messages.map((m, i) => (

                  <div

                    key={i}

                    className={`message ${m.role}`}

                  >

                    <small>

                      {m.role === 'farmer'
                        ? 'Farmer'
                        : 'Aethrix'}

                    </small>

                    <p>

                      {m.text}

                    </p>

                  </div>

                ))}


                {/* PARTIAL LIVE TRANSCRIPT */}

                {partial && (

                  <div className="message farmer">

                    <small>

                      Partial transcript

                    </small>

                    <p>

                      {partial}

                    </p>

                  </div>

                )}

              </div>


              {/* SPEECH READ-BACK BUTTON */}

              <button

                className="secondary full"

                disabled={!lastReply || busy}

                onClick={readBack}

              >

                <Volume2 size={18} />

                {mode === 'demo'

                  ? 'Read back (browser preview)'

                  : 'Play assistant voice'

                }

              </button>

            </section>


            {/* ============================
                STRUCTURED REPORT CARD
            ============================ */}

            <section

              className="report-card"

              id="report"

            >

              <div className="card-head">

                <div>

                  <span className="eyebrow">

                    02 / STRUCTURED DATA

                  </span>

                  <h3>

                    Crop-health report

                  </h3>

                </div>


                <span

                  className={`status ${
                    confirmed ? 'confirmed' : ''
                  }`}

                >

                  {confirmed

                    ? <Check size={14} />

                    : <ClipboardList size={14} />

                  }

                  {confirmed
                    ? 'Confirmed'
                    : 'Draft'}

                </span>

              </div>


              {/* REPORT COMPLETENESS */}

              <div className="progress-label">

                <span>

                  Report completeness

                </span>

                <strong>

                  {count} of 6 fields

                </strong>

              </div>

              <div

                className="progress"

                role="progressbar"

                aria-label="Report completeness"

                aria-valuenow={count}

                aria-valuemin={0}

                aria-valuemax={6}

              >

                <div

                  style={{
                    width: `${count / 6 * 100}%`
                  }}

                />

              </div>


              {/* STRUCTURED REPORT FIELDS */}

              <dl className="fields">

                {FIELDS.map(([key, label]) => (

                  <div key={key}>

                    <dt>

                      {label}

                    </dt>

                    <dd

                      className={

                        present(report[key])

                          ? 'filled'

                          : 'missing'

                      }

                    >

                      {display(report[key])}

                    </dd>

                  </div>

                ))}

              </dl>


              {/* OUTBREAK ESCALATION */}

              <div

                className={`escalation ${
                  report.escalation_required === true
                    ? 'urgent'
                    : ''
                }`}

                role="status"

              >

                <CircleAlert size={24} />

                <div>

                  <h4>

                    {report.escalation_required === true

                      ? 'Contact agriculture officer now'

                      : report.escalation_required === false

                      ? 'No escalation trigger reported'

                      : 'Escalation not assessed'

                    }

                  </h4>

                  <p>

                    {report.escalation_required === true

                      ? 'An outbreak warning sign has been reported. Contact your local agriculture officer immediately.'

                      : report.escalation_required === false

                      ? 'This does not establish that the crop is healthy. Seek local expert assistance if concerned.'

                      : 'Describe the crop symptoms to check for warning signs.'

                    }

                  </p>


                  {report.escalation_reasons.length > 0 && (

                    <ul>

                      {report.escalation_reasons.map(
                        (reason, i) => (

                          <li key={i}>

                            {reason}

                          </li>

                        )
                      )}

                    </ul>

                  )}

                </div>

              </div>


              {/* CONFIRMATION INSTRUCTIONS */}

              <p className="hint">

                {confirmed

                  ? 'Confirmed in this session. Export a copy if needed.'

                  : 'Listen to the read-back and correct any field by voice before confirming.'

                }

              </p>


              {/* REPORT EXPORT */}

              <button

                className="secondary full"

                disabled={!confirmed || busy}

                onClick={download}

              >

                <ArrowDownToLine size={18} />

                Export report JSON

              </button>


              <p className="fine-print">

                No pesticide or treatment advice.
                Aethrix supports reporting and
                referral, not diagnosis.

              </p>

            </section>

          </div>

        </section>


        {/* ================================
            HOW IT WORKS
        ================================ */}

        <section className="how">

          <div className="eyebrow">

            HOW IT WORKS

          </div>

          <h2>

            From field to report in three steps.

          </h2>


          <div className="steps">

            {[

              [

                '01',

                'Speak naturally',

                'Describe the crop, stage, symptoms, area and duration.'

              ],

              [

                '02',

                'Review & correct',

                'Listen to the report and correct missing or incorrect details.'

              ],

              [

                '03',

                'Take the next step',

                'Confirm the report and follow any agriculture officer referral.'

              ]

            ].map(([n, h, p]) => (

              <article key={n}>

                <span>

                  {n}

                </span>

                <h3>

                  {h}

                </h3>

                <p>

                  {p}

                </p>

              </article>

            ))}

          </div>

        </section>

      </main>


      {/* ==================================
          FOOTER
      ================================== */}

      <footer>

        <span>

          AETHRIX · Hack Odisha 6.0 · PS1 Agriculture

        </span>

        <span>

          Prototype · Synthetic test data only

        </span>

      </footer>

    </div>

  );

}

export default App;
