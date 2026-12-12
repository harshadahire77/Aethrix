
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

import { Link } from 'react-router-dom';

import '../../App.css';


// ==========================================
// APPLICATION CONFIGURATION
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

const EMPTY_REPORT = {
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
// SYNTHETIC FARMER CONVERSATIONS
// ==========================================

const EXAMPLES = {
  en: {
    first:
      'My cotton crop is flowering. I sowed it on 10 October 2026. Leaves across the whole two-acre plot have been turning yellow for four days.',

    correction:
      'No, five acres, not two.',

    confirm:
      'Yes, the report is correct.',

    reply:
      'Cotton, sown on 10 October 2026, flowering stage. Leaves across the whole two-acre plot are turning yellow for four days. Contact your local agriculture officer now. Is this report correct?',

    corrected:
      'Updated report: Cotton, sown on 10 October 2026, flowering stage. Widespread leaf yellowing across five acres for four days. Contact your local agriculture officer now. Is this report correct?',

    saved:
      'Your synthetic crop-health report has been confirmed in this session.'
  },

  hi: {
    first:
      'मेरी कपास की फसल में फूल आ रहे हैं। 10 अक्टूबर 2026 को बुवाई की थी। पूरे दो एकड़ में चार दिनों से पत्ते पीले पड़ रहे हैं।',

    correction:
      'नहीं, दो नहीं, पाँच एकड़।',

    confirm:
      'हाँ, रिपोर्ट सही है।',

    reply:
      'कपास, 10 अक्टूबर 2026 की बुवाई, फूल आने की अवस्था, चार दिनों से पूरे दो एकड़ में पत्ते पीले हैं। स्थानीय कृषि अधिकारी से अभी संपर्क करें। क्या रिपोर्ट सही है?',

    corrected:
      'सुधारित रिपोर्ट: कपास, 10 अक्टूबर 2026 की बुवाई, फूल आने की अवस्था, चार दिनों से पूरे पाँच एकड़ में पत्ते पीले हैं। स्थानीय कृषि अधिकारी से अभी संपर्क करें। क्या रिपोर्ट सही है?',

    saved:
      'काल्पनिक फसल स्वास्थ्य रिपोर्ट की पुष्टि हो गई है।'
  },

  mr: {
    first:
      'माझ्या कापसाला फुले आली आहेत. 10 ऑक्टोबर 2026 रोजी पेरणी केली. गेल्या चार दिवसांपासून संपूर्ण दोन एकरात पाने पिवळी पडत आहेत.',

    correction:
      'नाही, दोन नाही, पाच एकर.',

    confirm:
      'हो, अहवाल बरोबर आहे.',

    reply:
      'कापूस, 10 ऑक्टोबर 2026 रोजी पेरणी, फुलोरा अवस्था, चार दिवसांपासून संपूर्ण दोन एकरात पाने पिवळी पडत आहेत. स्थानिक कृषी अधिकाऱ्यांशी त्वरित संपर्क साधा. अहवाल बरोबर आहे का?',

    corrected:
      'सुधारित अहवाल: कापूस, 10 ऑक्टोबर 2026 रोजी पेरणी, फुलोरा अवस्था, चार दिवसांपासून संपूर्ण पाच एकरात पाने पिवळी पडत आहेत. स्थानिक कृषी अधिकाऱ्यांशी त्वरित संपर्क साधा. अहवाल बरोबर आहे का?',

    saved:
      'काल्पनिक पीक आरोग्य अहवालाची पुष्टी झाली आहे.'
  }
};


// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function display(value) {
  if (Array.isArray(value)) {
    return value.join(', ') || 'Not provided';
  }

  if (value && typeof value === 'object') {
    return `${value.value ?? ''} ${value.unit ?? ''}`.trim()
      || 'Not provided';
  }

  return value ?? 'Not provided';
}


function present(value) {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (value && typeof value === 'object') {
    return (
      typeof value.value === 'number' &&
      Number.isFinite(value.value) &&
      value.value >= 0 &&
      typeof value.unit === 'string' &&
      value.unit.trim() !== ''
    );
  }

  return (
    value != null &&
    String(value).trim() !== ''
  );
}


function validQuantity(value) {
  return value === null || (
    value &&
    typeof value === 'object' &&
    typeof value.value === 'number' &&
    Number.isFinite(value.value) &&
    value.value >= 0 &&
    typeof value.unit === 'string' &&
    value.unit.trim() !== ''
  );
}


function validReport(report) {
  if (!report || typeof report !== 'object') {
    return false;
  }

  const validTextFields = [
    'crop',
    'sowing_date',
    'growth_stage'
  ].every(key =>
    report[key] === null ||
    typeof report[key] === 'string'
  );

  return (
    FIELDS.every(([key]) =>
      Object.hasOwn(report, key)
    ) &&

    validTextFields &&

    Array.isArray(report.symptoms) &&

    report.symptoms.every(
      item => typeof item === 'string'
    ) &&

    validQuantity(report.affected_area) &&

    validQuantity(report.duration) &&

    [true, false, null].includes(
      report.escalation_required
    ) &&

    Array.isArray(report.escalation_reasons) &&

    report.escalation_reasons.every(
      item => typeof item === 'string'
    ) &&

    typeof report.confirmed_by_farmer === 'boolean' &&

    ['draft', 'confirmed'].includes(report.status) &&

    (
      report.confirmed_by_farmer ===
      (report.status === 'confirmed')
    ) &&

    (
      report.status !== 'confirmed' ||
      FIELDS.every(([key]) => present(report[key]))
    )
  );
}


// ==========================================
// MAIN CROP ASSISTANT COMPONENT
// ==========================================

function CropAssistant() {

  // ========================================
  // APPLICATION STATE
  // ========================================

  const [mode, setMode] = useState('demo');

  const [language, setLanguage] = useState('en');

  const [report, setReport] = useState(EMPTY_REPORT);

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

  const messagesContainer = useRef(null);


  // ========================================
  // DERIVED STATE
  // ========================================

  const busy = [
    'connecting',
    'recording',
    'processing'
  ].includes(status);

  const completedFields = FIELDS.filter(
    ([key]) => present(report[key])
  ).length;

  const sample =
    EXAMPLES[language] || EXAMPLES.en;

  const confirmed =
    report.confirmed_by_farmer &&
    report.status === 'confirmed';


  // ========================================
  // RESOURCE CLEANUP
  // ========================================

  function cleanup() {
    clearTimeout(timer.current);

    if (recorder.current) {
      recorder.current.ondataavailable = null;
      recorder.current.onstop = null;
      recorder.current.onerror = null;

      if (recorder.current.state !== 'inactive') {
        recorder.current.stop();
      }

      recorder.current = null;
    }

    if (stream.current) {
      stream.current.getTracks().forEach(
        track => track.stop()
      );

      stream.current = null;
    }

    if (socket.current) {
      socket.current.onopen = null;
      socket.current.onclose = null;
      socket.current.onerror = null;
      socket.current.onmessage = null;

      socket.current.close();
      socket.current = null;
    }
  }


  function stopPlayback() {
    window.speechSynthesis?.cancel();

    if (player.current) {
      player.current.pause();
      player.current = null;
    }
  }


  useEffect(() => {
    return () => {
      generation.current += 1;

      cleanup();
      stopPlayback();
    };
  }, []);


  // ========================================
  // AUTO-SCROLL CONVERSATION
  // ========================================

  useEffect(() => {
    if (messagesContainer.current) {
      messagesContainer.current.scrollTop =
        messagesContainer.current.scrollHeight;
    }
  }, [messages, partial]);


  // ========================================
  // RESET CONVERSATION
  // ========================================

  function reset(
    nextMode = mode,
    nextLanguage = language
  ) {
    generation.current += 1;

    cleanup();
    stopPlayback();

    session.current = null;

    setMode(nextMode);
    setLanguage(nextLanguage);
    setReport(EMPTY_REPORT);
    setMessages([]);
    setPartial('');
    setStatus('idle');
    setError('');
    setStep(0);
    setLastReply('');
    setAudioData(null);
  }


  // ========================================
  // APPEND CONVERSATION MESSAGES
  // ========================================

  function append(transcript, reply) {
    setMessages(previous => [
      ...previous,

      ...(transcript
        ? [{
            role: 'farmer',
            text: transcript,
            language
          }]
        : []),

      ...(reply
        ? [{
            role: 'assistant',
            text: reply,
            language
          }]
        : [])
    ]);

    setLastReply(reply || '');
  }


  // ========================================
  // SYNTHETIC DEMONSTRATION
  // ========================================

  function demoTurn() {
    stopPlayback();
    setError('');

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
          'Whole-plot leaf yellowing — synthetic challenge example. Agricultural guideline validation pending.'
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

      setReport(previous => ({
        ...previous,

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

      setReport(previous => ({
        ...previous,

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
    generation.current += 1;

    cleanup();

    setPartial('');
    setError(message);
    setStatus('idle');
  }


  // ========================================
  // CANCEL CURRENT VOICE TURN
  // ========================================

  function cancelTurn() {
    generation.current += 1;

    cleanup();
    stopPlayback();

    setStatus('idle');
    setPartial('');
    setError('');
  }


  // ========================================
  // STOP MICROPHONE RECORDING
  // ========================================

  function finish() {
    if (recorder.current?.state === 'recording') {
      clearTimeout(timer.current);

      setStatus('processing');

      recorder.current.stop();
    }
  }


  // ========================================
  // LIVE VOICE RECORDING
  // ========================================

  async function start() {
    if (!VOICE_URL) {
      setError(
        'Live voice backend is not configured yet.'
      );

      return;
    }

    if (
      !navigator.mediaDevices?.getUserMedia ||
      !window.MediaRecorder
    ) {
      setError(
        'Microphone recording is unavailable. Use a supported browser with HTTPS or localhost.'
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

      // Validate WebSocket URL.

      const url = new URL(VOICE_URL);

      if (
        !['ws:', 'wss:'].includes(url.protocol) ||
        (
          window.location.protocol === 'https:' &&
          url.protocol !== 'wss:'
        )
      ) {
        throw new Error(
          'A valid WebSocket URL is required. Use WSS on HTTPS websites.'
        );
      }


      // Request microphone access.

      const media =
        await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1
          }
        });


      // Ignore outdated microphone requests.

      if (run !== generation.current) {
        media.getTracks().forEach(
          track => track.stop()
        );

        return;
      }

      stream.current = media;


      // Select browser-supported audio format.

      const preferredFormat = [
        'audio/webm;codecs=opus',
        'audio/ogg;codecs=opus',
        'audio/mp4'
      ].find(format =>
        MediaRecorder.isTypeSupported(format)
      );


      // Create recorder.

      const rec = new MediaRecorder(
        media,
        preferredFormat
          ? { mimeType: preferredFormat }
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


      // ====================================
      // WEBSOCKET CONNECTION OPEN
      // ====================================

      ws.onopen = () => {
        if (run !== generation.current) return;

        clearTimeout(timer.current);

        ws.send(JSON.stringify({
          type: 'start',

          session_id: session.current,

          language,

          mime_type: rec.mimeType
        }));


        // Send microphone audio chunks.

        rec.ondataavailable = event => {
          if (
            run !== generation.current ||
            ws.readyState !== WebSocket.OPEN ||
            !event.data.size
          ) {
            return;
          }

          if (ws.bufferedAmount > 2_000_000) {
            fail(
              'Your connection is too slow. Please retry.'
            );

            return;
          }

          ws.send(event.data);
        };


        // Send end-of-turn message.

        rec.onstop = () => {
          if (run !== generation.current) return;

          media.getTracks().forEach(
            track => track.stop()
          );

          stream.current = null;

          if (ws.readyState !== WebSocket.OPEN) {
            fail(
              'Voice server connection was lost.'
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


        // Handle recording errors.

        rec.onerror = () => {
          if (run === generation.current) {
            fail('Audio recording failed.');
          }
        };


        // Start streaming.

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
      // RECEIVE BACKEND RESPONSES
      // ====================================

      ws.onmessage = event => {
        if (run !== generation.current) return;

        try {
          const data = JSON.parse(event.data);


          // Streaming partial transcript.

          if (
            data.type === 'partial' &&
            typeof data.text === 'string'
          ) {
            setPartial(data.text);
          }


          // Completed conversation turn.

          else if (data.type === 'turn') {

            if (
              typeof data.session_id !== 'string' ||
              typeof data.transcript !== 'string' ||
              typeof data.reply !== 'string' ||
              !validReport(data.report)
            ) {
              throw new Error(
                'Invalid voice response.'
              );
            }

            session.current = data.session_id;

            setReport(data.report);

            append(
              data.transcript,
              data.reply
            );

            setPartial('');


            // Receive Gnani Timbre audio.

            const audio = data.audio_base64;

            const supportedAudio = [
              'audio/mpeg',
              'audio/wav',
              'audio/ogg',
              'audio/mp4',
              'audio/webm'
            ];

            if (
              typeof audio === 'string' &&
              audio.length > 0 &&
              audio.length < 10_000_000 &&
              supportedAudio.includes(
                data.audio_mime
              )
            ) {

              const audioSource =
                `data:${data.audio_mime};base64,${audio}`;

              setAudioData(audioSource);

              player.current = new Audio(
                audioSource
              );

              player.current.play().catch(() => {
                // Manual playback remains available.
              });
            }

            cleanup();

            setStatus('idle');
          }


          // Backend error response.

          else if (data.type === 'error') {
            fail(
              'The voice service reported an error. Please retry.'
            );
          }

        } catch {
          fail(
            'The voice server returned an invalid response.'
          );
        }
      };


      // ====================================
      // WEBSOCKET ERROR
      // ====================================

      ws.onerror = () => {
        if (run === generation.current) {
          fail(
            'Could not connect to the voice backend.'
          );
        }
      };


      // ====================================
      // UNEXPECTED DISCONNECTION
      // ====================================

      ws.onclose = () => {
        if (run === generation.current) {
          fail(
            'Voice connection closed before the report arrived.'
          );
        }
      };

    } catch (err) {
      if (run === generation.current) {
        fail(
          err.message ||
          'Microphone permission was denied.'
        );
      }
    }
  }


  // ========================================
  // VOICE READ-BACK
  // ========================================

  async function readBack() {
    setError('');

    stopPlayback();

    if (mode === 'demo') {

      if (
        !window.speechSynthesis ||
        !window.SpeechSynthesisUtterance
      ) {
        setError(
          'Browser speech playback is unavailable. You can read the assistant response instead.'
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

      utterance.rate = 0.95;

      utterance.onerror = () => {
        setError(
          'Speech playback failed. A compatible language voice may be unavailable.'
        );
      };

      window.speechSynthesis.speak(
        utterance
      );

    } else if (audioData) {

      try {
        player.current = new Audio(audioData);

        await player.current.play();

      } catch {
        setError(
          'Could not play the returned voice audio.'
        );
      }

    } else {

      setError(
        'No Gnani audio was returned for this conversation turn.'
      );
    }
  }


  // ========================================
  // DOWNLOAD CONFIRMED REPORT
  // ========================================

  function downloadReport() {
    if (!confirmed) return;

    const exportData = {
      ...report,

      language,

      mode,

      exported_at: new Date().toISOString()
    };

    const blob = new Blob(
      [
        JSON.stringify(
          exportData,
          null,
          2
        )
      ],
      {
        type: 'application/json'
      }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;

    link.download =
      'aethrix-crop-health-report.json';

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  }


  // ========================================
  // MAIN USER INTERFACE
  // ========================================

  return (
    <div className="app">

      {/* ==================================
          NAVIGATION HEADER
      ================================== */}

      <header className="header">

        <Link
          className="brand"
          to="/"
        >
          <span className="brand-mark">
            <Sprout size={27} />
          </span>

          <span>
            AETHRIX

            <small>
              VOICE FOR THE FIELD
            </small>
          </span>
        </Link>

        <nav aria-label="Assistant navigation">

          <Link to="/">
            Home
          </Link>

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

        {/* ==================================
            HERO SECTION
        ================================== */}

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
              language. Build a structured field
              report, review it aloud and know
              when to contact an agriculture officer.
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


        {/* ==================================
            ASSISTANT WORKSPACE
        ================================== */}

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


            {/* DEMO AND LIVE MODE */}

            <div
              className="mode-switch"
              aria-label="Application mode"
            >

              <button
                type="button"

                className={
                  mode === 'demo'
                    ? 'selected'
                    : ''
                }

                aria-pressed={mode === 'demo'}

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
                type="button"

                className={
                  mode === 'live'
                    ? 'selected'
                    : ''
                }

                aria-pressed={mode === 'live'}

                disabled={busy}

                onClick={() => reset('live')}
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

                ? 'Synthetic demo: sample conversations and preset crop report data. Browser read-back is not Gnani TTS.'

                : 'Live mode: use synthetic test data only. Audio is sent to the configured backend. Do not speak private information.'
              }
            </span>

          </div>


          {/* IMMEDIATE OUTBREAK WARNING */}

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
                  An outbreak warning sign has
                  been reported. Do not wait for
                  the report to be complete.
                </p>

              </div>

            </div>

          )}


          <div className="workspace-grid">


            {/* ==============================
                VOICE INPUT CARD
            ============================== */}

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


                {/* LANGUAGE SELECTION */}

                <label className="language">

                  <Globe2 size={17} />

                  <select
                    aria-label="Spoken language"

                    value={language}

                    disabled={busy}

                    onChange={event =>
                      reset(
                        mode,
                        event.target.value
                      )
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
                        lang={code}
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

                {/* DECORATIVE WAVEFORM */}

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

                    (_, index) => (

                      <span
                        key={index}

                        style={{
                          height: `${
                            10 +
                            Math.abs(
                              Math.sin(index * 1.32) *
                              Math.cos(index * 0.31)
                            ) * 45
                          }px`
                        }}
                      />

                    )
                  )}

                </div>


                {/* PUSH-TO-TALK BUTTON */}

                <button
                  type="button"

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


                {/* RECORDING STATUS */}

                <strong
                  role="status"
                  aria-live="polite"
                >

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

                    ? 'No microphone or external API is needed for this demonstration.'

                    : !VOICE_URL

                    ? 'Live voice backend is not configured yet.'

                    : 'Speak naturally. Each turn can last up to 60 seconds.'
                  }

                </p>


                {/* SYNTHETIC CONVERSATION */}

                {mode === 'demo' && (

                  <button
                    type="button"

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


                {/* CANCEL RECORDING */}

                {busy && (

                  <button
                    type="button"

                    className="secondary"

                    onClick={cancelTurn}
                  >
                    Cancel turn
                  </button>

                )}

              </div>


              {/* ERROR MESSAGE */}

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
                  type="button"

                  className="text-button"

                  onClick={() => reset()}
                >
                  <RotateCcw size={15} />

                  New report
                </button>

              </div>


              {/* TRANSCRIPT AND MESSAGES */}

              <div
                ref={messagesContainer}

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


                {messages.map((message, index) => (

                  <div
                    key={index}

                    className={`message ${message.role}`}
                  >

                    <small>

                      {message.role === 'farmer'
                        ? 'Farmer'
                        : 'Aethrix'}

                    </small>

                    <p lang={message.language}>
                      {message.text}
                    </p>

                  </div>

                ))}


                {/* LIVE PARTIAL TRANSCRIPT */}

                {partial && (

                  <div className="message farmer">

                    <small>
                      Partial transcript
                    </small>

                    <p lang={language}>
                      {partial}
                    </p>

                  </div>

                )}

              </div>


              {/* READ-BACK CONTROL */}

              <button
                type="button"

                className="secondary full"

                disabled={
                  !lastReply ||
                  busy
                }

                onClick={readBack}
              >

                <Volume2 size={18} />

                {mode === 'demo'

                  ? 'Read back (browser preview)'

                  : 'Play assistant voice'
                }

              </button>

            </section>


            {/* ==============================
                STRUCTURED REPORT CARD
            ============================== */}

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


                {/* REPORT STATUS */}

                <span
                  className={`status ${
                    confirmed
                      ? 'confirmed'
                      : ''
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
                  {completedFields} of 6 fields
                </strong>

              </div>

              <div
                className="progress"

                role="progressbar"

                aria-label="Report completeness"

                aria-valuenow={completedFields}

                aria-valuemin={0}

                aria-valuemax={6}
              >

                <div
                  style={{
                    width:
                      `${completedFields / 6 * 100}%`
                  }}
                />

              </div>


              {/* SIX REQUIRED REPORT FIELDS */}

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


              {/* OUTBREAK ESCALATION STATUS */}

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
                        (reason, index) => (

                          <li key={index}>
                            {reason}
                          </li>

                        )
                      )}

                    </ul>

                  )}

                </div>

              </div>


              {/* REPORT CONFIRMATION GUIDANCE */}

              <p className="hint">

                {confirmed

                  ? 'Report confirmed in this session. Export a copy if needed.'

                  : 'Listen to the read-back and correct any missing or incorrect field by voice before confirming.'
                }

              </p>


              {/* DOWNLOAD REPORT */}

              <button
                type="button"

                className="secondary full"

                disabled={
                  !confirmed ||
                  busy
                }

                onClick={downloadReport}
              >

                <ArrowDownToLine size={18} />

                Export report JSON

              </button>


              {/* AGRICULTURAL SAFETY NOTICE */}

              <p className="fine-print">

                No pesticide or treatment advice.

                Aethrix supports crop-health
                reporting and agriculture officer
                referral, not disease diagnosis.

              </p>

            </section>

          </div>

        </section>


        {/* ==================================
            HOW IT WORKS
        ================================== */}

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
                'Describe the crop, sowing date, growth stage, symptoms, affected area and duration.'
              ],

              [
                '02',
                'Review & correct',
                'Listen to the structured report and correct missing or incorrect details through voice.'
              ],

              [
                '03',
                'Take the next step',
                'Confirm the report and follow any agriculture officer referral.'
              ]
            ].map(([number, heading, text]) => (

              <article key={number}>

                <span>
                  {number}
                </span>

                <h3>
                  {heading}
                </h3>

                <p>
                  {text}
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

export default CropAssistant;
