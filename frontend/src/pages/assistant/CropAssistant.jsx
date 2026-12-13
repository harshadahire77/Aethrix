import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, UserButton } from "@clerk/react";
import {
  ArrowLeft,
  ArrowDownToLine,
  AudioLines,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Globe2,
  Mic,
  RotateCcw,
  Send,
  ShieldCheck,
  Sprout,
  Square,
  Volume2,
  Wifi,
  WifiOff,
} from "lucide-react";

const VOICE_URL =
  import.meta.env.VITE_VOICE_WS_URL ||
  "ws://127.0.0.1:8000/ws/voice";

const LANGUAGES = [
  ["en-IN", "English"],
  ["hi-IN", "हिन्दी"],
  ["mr-IN", "मराठी"],
  ["bn-IN", "বাংলা"],
  ["gu-IN", "ગુજરાતી"],
  ["kn-IN", "ಕನ್ನಡ"],
  ["ml-IN", "മലയാളം"],
  ["pa-IN", "ਪੰਜਾਬੀ"],
  ["ta-IN", "தமிழ்"],
  ["te-IN", "తెలుగు"],
];

const FIELDS = [
  ["crop", "Crop name"],
  ["sowing_date", "Sowing date"],
  ["growth_stage", "Growth stage"],
  ["symptom", "Symptoms"],
  ["area_affected", "Affected area"],
  ["since_when", "Since when"],
];

const EMPTY_REPORT = Object.fromEntries(
  FIELDS.map(([key]) => [key, null])
);

// ==========================================
// CONFIRMED REPORT DOWNLOADS
// ==========================================

function buildExportRows(turn, report, escalation, language) {
  const assessed = Boolean(escalation);
  const urgent = Boolean(escalation?.requires_escalation);
  return [
    ...FIELDS.map(([key, label]) => [label, report[key] || "Not provided"]),
    ["Status", "Confirmed"],
    ["Report completeness", "6 of 6 fields (100%)"],
    ["Language", LANGUAGES.find(([code]) => code === language)?.[0] || language],
    ["Escalation", urgent ? "Urgent attention required" : assessed ? "No escalation rule matched" : "Not assessed"],
    ["Action", urgent ? "Contact your local agriculture officer now." : assessed ? "No prototype rule matched. This does not establish crop health." : "Escalation was not assessed."],
    ["Reasons", escalation?.reasons?.join("; ") || "None recorded"],
    ["Matched rules", escalation?.matched_rules?.join(", ") || "None recorded"],
    ["Rule version", escalation?.rule_version || "Not provided"],
    ["Session ID", turn.session_id || "Not provided"],
    ["Exported at (UTC)", new Date().toISOString()],
    ["Notice", "Hackathon prototype. Synthetic data only. Reporting and referral only; no diagnosis, pesticide or treatment advice."],
  ].map(([label, value]) => [label, String(value)]);
}

function csvCell(value) {
  let text = String(value);
  // Prevent spreadsheet applications from interpreting data as formulas.
  if (/^[\s\uFEFF]*[=+\-@]/u.test(text) || /^[\t\r\n]/u.test(text)) {
    text = "'" + text;
  }
  return '"' + text.replace(/"/g, '""') + '"';
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

// Use browser fonts and shaping for multilingual values. Each PDF page
// is rendered at 2x resolution; no external fonts or report upload needed.
function renderReportPdf(pdf, rows) {
  const W = 595;
  const H = 842;
  const M = 42;
  const BOTTOM = H - 62;
  const canvas = document.createElement("canvas");
  canvas.width = W * 2;
  canvas.height = H * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("PDF rendering is unavailable in this browser.");
  ctx.scale(2, 2);
  let page = 1;
  let y = 0;
  const family = 'system-ui, "Nirmala UI", "Noto Sans", sans-serif';
  const segmenter = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;
  const font = (size, weight = 400) => `${weight} ${size}px ${family}`;

  function wrap(text, width) {
    const lines = [];
    for (const paragraph of text.split(/\r\n|\r|\n/)) {
      let line = "";
      const units = segmenter
        ? Array.from(segmenter.segment(paragraph), part => part.segment)
        : Array.from(paragraph);
      for (const unit of units) {
        if (line && ctx.measureText(line + unit).width > width) {
          // Prefer a word boundary when available, otherwise split a long token.
          const split = line.lastIndexOf(" ");
          if (split > 0) {
            lines.push(line.slice(0, split).trimEnd());
            line = line.slice(split + 1) + unit;
          } else {
            lines.push(line);
            line = unit.trimStart();
          }
        } else {
          line += unit;
        }
      }
      lines.push(line.trimEnd());
    }
    return lines;
  }

  function beginPage() {
    ctx.fillStyle = "#fffefa";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#1d4532";
    ctx.fillRect(0, 0, W, 94);
    ctx.fillStyle = "#ffffff";
    ctx.font = font(12, 700);
    ctx.fillText("AETHRIX  /  VOICE FOR THE FIELD", M, 29);
    ctx.font = font(23, 600);
    ctx.fillText("Crop-health report", M, 62);
    ctx.font = font(10);
    ctx.fillText("PS1 Agriculture | Hack Odisha 6.0", M, 80);
    y = 120;
  }

  function finishPage() {
    ctx.strokeStyle = "#cdd9cc";
    ctx.beginPath();
    ctx.moveTo(M, H - 47);
    ctx.lineTo(W - M, H - 47);
    ctx.stroke();
    ctx.fillStyle = "#53675a";
    ctx.font = font(10);
    ctx.fillText("Aethrix | Confirmed crop report", M, H - 29);
    ctx.textAlign = "right";
    ctx.fillText(`Page ${page}`, W - M, H - 29);
    ctx.textAlign = "left";
    if (page > 1) pdf.addPage("a4", "portrait");
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0,
      pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight(),
      undefined, "FAST");
  }

  function nextPage() {
    finishPage();
    page += 1;
    beginPage();
  }

  beginPage();
  for (const [label, value] of rows) {
    const urgent = (label === "Escalation" && value.startsWith("Urgent")) ||
      (label === "Action" && value.startsWith("Contact your"));
    if (y + 42 > BOTTOM) nextPage();
    ctx.font = font(10, 700);
    ctx.fillStyle = urgent ? "#a13927" : "#53675a";
    ctx.fillText(label.toUpperCase(), M, y);
    y += 18;
    ctx.font = font(13, 500);
    const lines = wrap(value, W - M * 2);
    for (const line of lines) {
      if (y + 19 > BOTTOM) {
        nextPage();
        ctx.font = font(10, 700);
        ctx.fillStyle = urgent ? "#a13927" : "#53675a";
        ctx.fillText(`${label.toUpperCase()} (CONTINUED)`, M, y);
        y += 18;
      }
      ctx.font = font(13, 500);
      ctx.fillStyle = urgent ? "#a13927" : "#1d3328";
      ctx.fillText(line, M, y);
      y += 19;
    }
    ctx.strokeStyle = "#e0e5dc";
    ctx.beginPath();
    ctx.moveTo(M, y - 5);
    ctx.lineTo(W - M, y - 5);
    ctx.stroke();
    y += 12;
  }
  finishPage();
  return pdf.output("blob");
}

// ==========================================
// PCM AUDIO WORKLET
// ==========================================

const PCM_WORKLET = `
class AethrixPCMProcessor extends AudioWorkletProcessor {
  process(inputs, outputs) {
    const input = inputs[0]?.[0];

    if (input && input.length) {
      const buffer = new ArrayBuffer(input.length * 2);
      const view = new DataView(buffer);

      for (let i = 0; i < input.length; i++) {
        const sample = Math.max(-1, Math.min(1, input[i]));

        view.setInt16(
          i * 2,
          sample < 0 ? sample * 32768 : sample * 32767,
          true
        );
      }

      this.port.postMessage(buffer, [buffer]);
    }

    for (const output of outputs) {
      for (const channel of output) {
        channel.fill(0);
      }
    }

    return true;
  }
}

registerProcessor("aethrix-pcm", AethrixPCMProcessor);
`;

// ==========================================
// CONNECTION HELPERS
// ==========================================

function sendJSON(connection, data) {
  if (connection?.ws.readyState !== WebSocket.OPEN) {
    throw new Error("Voice server is not connected.");
  }

  connection.ws.send(JSON.stringify(data));
}

function releaseMicrophone(connection) {
  if (!connection) return;

  clearTimeout(connection.recordTimer);

  const capture = connection.capture;

  connection.capture = null;

  if (!capture) return;

  if (capture.node) {
    capture.node.port.onmessage = null;
    capture.node.disconnect();
  }

  capture.source?.disconnect();
  capture.gain?.disconnect();

  capture.media?.getTracks().forEach((track) => {
    track.stop();
  });

  if (capture.context?.state !== "closed") {
    capture.context?.close().catch(() => {});
  }
}

function disposeConnection(connection) {
  if (!connection) return;

  clearInterval(connection.refreshTimer);
  clearTimeout(connection.connectionTimer);

  releaseMicrophone(connection);

  connection.ws.onmessage = null;
  connection.ws.onclose = null;
  connection.ws.onerror = null;

  if (connection.ws.readyState < WebSocket.CLOSING) {
    connection.ws.close();
  }
}

// ==========================================
// MAIN ASSISTANT COMPONENT
// ==========================================

export async function downloadConfirmedReport(format, turn) {
  if (turn?.confirmed !== true || !FIELDS.every(([key]) => typeof turn.report?.[key] === "string" && turn.report[key].trim())) {
    throw new Error("Complete and confirm the report first.");
  }
  const rows = buildExportRows(turn, turn.report, turn.escalation, turn.language);
      let blob;
      if (format === "txt") {
        const content = [
          "AETHRIX - CROP-HEALTH REPORT",
          "=".repeat(32),
          ...rows.map(([label, value]) => `${label}: ${value}`),
          "",
        ].join("\r\n");
        blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      } else if (format === "csv") {
        const content = [rows.map(row => row[0]), rows.map(row => row[1])]
          .map(row => row.map(csvCell).join(","))
          .join("\r\n") + "\r\n";
        blob = new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" });
      } else if (format === "pdf") {
        const { jsPDF } = await import("jspdf");
        const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4", compress: true });
        pdf.setProperties({ title: "Aethrix Crop-health Report", subject: "Confirmed crop-health report", creator: "Aethrix" });
        blob = renderReportPdf(pdf, rows);
      } else {
        throw new Error("Unsupported export format.");
      }
      downloadBlob(blob, `aethrix-crop-report.${format}`);
}

export default function CropAssistant({ embedded = false } = {}) {
  const Heading = embedded ? "h2" : "h1";
  const {
    isLoaded,
    isSignedIn,
    getToken,
    userId,
    sessionId,
  } = useAuth();

  const [language, setLanguage] = useState("en-IN");
  const [status, setStatus] = useState("disconnected");
  const [report, setReport] = useState(EMPTY_REPORT);
  const [messages, setMessages] = useState([]);
  const [escalation, setEscalation] = useState(null);
  const [lastTurn, setLastTurn] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [audioNotice, setAudioNotice] = useState("");
  const [nextField, setNextField] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [historyNotice, setHistoryNotice] = useState("");
  const [historySaved, setHistorySaved] = useState(false);

  const connectionRef = useRef(null);
  const audioUrlRef = useRef("");
  const audioPlayerRef = useRef(null);
  const messagesRef = useRef(null);

  const completedFields = FIELDS.filter(([key]) => {
    return report[key] != null &&
      String(report[key]).trim() !== "";
  }).length;

  const progress = Math.round(
    (completedFields / FIELDS.length) * 100
  );

  const connected = [
    "ready",
    "preparing",
    "recording",
    "processing",
  ].includes(status);

  const busy = [
    "connecting",
    "preparing",
    "recording",
    "processing",
  ].includes(status);

  // ========================================
  // CLEANUP
  // ========================================

  useEffect(() => {
    return () => {
      disposeConnection(connectionRef.current);
      connectionRef.current = null;

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = "";
      }
    };
  }, [sessionId, userId]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) {
      disposeConnection(connectionRef.current);
      connectionRef.current = null;
      setStatus("disconnected");
    }
  }, [isLoaded, isSignedIn]);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop =
        messagesRef.current.scrollHeight;
    }
  }, [messages]);

  // Automatically speak each WAV reply received from Timbre.
  // Keep native controls available if browser autoplay is blocked.
  useEffect(() => {
    const player = audioPlayerRef.current;

    if (
      !isSignedIn ||
      !audioUrl ||
      audioUrlRef.current !== audioUrl ||
      !player
    ) {
      return;
    }

    let active = true;

    player.muted = false;
    player.volume = 1;

    player.play().catch((err) => {
      if (
        !active ||
        audioUrlRef.current !== audioUrl ||
        err.name === "AbortError"
      ) {
        return;
      }

      setAudioNotice(
        err.name === "NotAllowedError"
          ? "Automatic playback was blocked. Tap Play to hear the assistant."
          : "Could not start voice playback. Try Play or read the assistant response."
      );
    });

    return () => {
      active = false;
      player.pause();
    };
  }, [audioUrl, isSignedIn, sessionId, userId]);

  function clearAudio() {
    audioPlayerRef.current?.pause();

    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = "";
    }

    setAudioUrl("");
    setAudioNotice("");
  }

  function finishUnacknowledgedSave(connection) {
    if (connection?.pendingConfirmedTurn == null) return;

    connection.pendingConfirmedTurn = null;
    setHistorySaved(false);
    setHistoryNotice(
      "Database storage was not confirmed. Check Crop Reports or export a copy before leaving."
    );
  }

  function disconnect() {
    const connection = connectionRef.current;

    finishUnacknowledgedSave(connection);

    connectionRef.current = null;

    disposeConnection(connection);
    clearAudio();

    setStatus("disconnected");
  }

  function fail(connection, message) {
    if (connectionRef.current !== connection) return;

    disconnect();
    setError(message);
  }

  function resetReport() {
    disconnect();

    setReport({ ...EMPTY_REPORT });
    setMessages([]);
    setEscalation(null);
    setLastTurn(null);
    setConfirmed(false);
    setExportError("");
    setHistoryNotice("");
    setHistorySaved(false);
    setNextField(null);
    setText("");
    setError("");
  }

  // ========================================
  // AUTHENTICATED WEBSOCKET
  // ========================================

  function connectAssistant() {
    if (!isLoaded || !isSignedIn) {
      setError("Please sign in to continue.");
      return;
    }

    resetReport();
    setStatus("connecting");

    let ws;

    try {
      const url = new URL(VOICE_URL);

      if (
        !["ws:", "wss:"].includes(url.protocol) ||
        (
          window.location.protocol === "https:" &&
          url.protocol !== "wss:"
        )
      ) {
        throw new Error("Invalid voice server URL.");
      }

      ws = new WebSocket(url);
    } catch (err) {
      setStatus("disconnected");
      setError(err.message);
      return;
    }

    ws.binaryType = "arraybuffer";

    const connection = {
      ws,
      phase: "connecting",
      capture: null,
      refreshTimer: null,
      recordTimer: null,
      connectionTimer: null,
      refreshing: false,
      pendingAudio: null,
      pendingConfirmedTurn: null,
      bytesSent: 0,
    };

    connectionRef.current = connection;

    function updatePhase(phase) {
      connection.phase = phase;
      setStatus(phase);
    }

    connection.connectionTimer = setTimeout(() => {
      fail(connection, "Voice connection timed out.");
    }, 20000);

    // Obtain fresh JWTs directly from Clerk.
    async function authenticate(type) {
      const token = await getToken({
        skipCache: true,
      });

      if (connectionRef.current !== connection) {
        return;
      }

      if (!token) {
        throw new Error("Clerk session unavailable.");
      }

      sendJSON(connection, {
        type,
        token,
      });
    }

    // Renew authentication during long conversations.
    async function refreshAuthentication() {
      if (connection.refreshing) return;

      connection.refreshing = true;

      try {
        await authenticate("auth_refresh");
      } catch {
        fail(connection, "Session renewal failed.");
      } finally {
        connection.refreshing = false;
      }
    }

    ws.onmessage = async (event) => {
      if (connectionRef.current !== connection) return;

      try {
        // Binary WAV response from Timbre.
        if (event.data instanceof ArrayBuffer) {
          const pending = connection.pendingAudio;

          if (
            !pending ||
            event.data.byteLength !== pending.size_bytes
          ) {
            throw new Error("Invalid audio response.");
          }

          connection.pendingAudio = null;

          const blob = new Blob(
            [event.data],
            { type: "audio/wav" }
          );

          clearAudio();

          const url = URL.createObjectURL(blob);

          audioUrlRef.current = url;
          setAudioUrl(url);

          return;
        }

        const message = JSON.parse(event.data);

        switch (message.type) {
          case "auth_required":
            await authenticate("authenticate");
            break;

          case "authenticated":
            if (message.user_id !== userId) {
              throw new Error("User identity mismatch.");
            }

            clearInterval(connection.refreshTimer);

            connection.refreshTimer = setInterval(
              refreshAuthentication,
              20000
            );
            break;

          case "auth_refreshed":
            break;

          case "auth_error":
            fail(
              connection,
              message.message ||
                "Authentication rejected."
            );
            break;

          case "connected":
            if (
              message.sample_rate !== 16000 ||
              message.audio_format !== "pcm_s16le" ||
              message.channels !== 1
            ) {
              throw new Error(
                "Unsupported server audio format."
              );
            }

            sendJSON(connection, {
              type: "start",
              language,
            });
            break;

          case "session_started":
            if (message.user_id !== userId) {
              throw new Error("Session identity mismatch.");
            }

            clearTimeout(connection.connectionTimer);

            connection.reportSessionId = message.session_id;

            updatePhase("ready");

            setMessages([
              {
                role: "assistant",
                text: "Describe your crop, symptoms, affected area and how long you have noticed the problem.",
              },
            ]);
            break;

          case "recording_started": {
            const capture = connection.capture;

            if (!capture) {
              sendJSON(connection, {
                type: "audio_cancel",
              });
              break;
            }

            connection.bytesSent = 0;

            updatePhase("recording");

            capture.source.connect(capture.node);
            capture.node.connect(capture.gain);
            capture.gain.connect(
              capture.context.destination
            );

            connection.recordTimer = setTimeout(() => {
              stopRecording(connection);
            }, 28500);

            break;
          }

          case "recording_cancelled":
            releaseMicrophone(connection);
            updatePhase("ready");
            break;

          case "processing":
            updatePhase("processing");
            break;

          case "turn_result": {
            const turn = message.data;

            if (
              !turn?.report ||
              turn.session_id !== connection.reportSessionId
            ) {
              throw new Error("Invalid report response.");
            }

            setReport(turn.report);
            setEscalation(turn.escalation);
            setConfirmed(Boolean(turn.confirmed));
            setNextField(turn.next_field);
            setLastTurn(turn);

            // Confirmation and database persistence are separate server events.
            connection.pendingConfirmedTurn = null;
            setHistorySaved(false);
            setHistoryNotice("");

            if (turn.confirmed === true) {
              if (Number.isInteger(turn.turn_number)) {
                connection.pendingConfirmedTurn = turn.turn_number;
                setHistoryNotice("Report confirmed. Waiting for database save confirmation...");
              } else {
                setHistoryNotice(
                  "Database storage could not be verified. Export a copy before leaving."
                );
              }
            }

            setMessages((previous) => [
              ...previous,
              {
                role: "farmer",
                text: turn.transcript,
              },
              {
                role: "assistant",
                text: turn.reply,
              },
            ]);

            break;
          }

          case "persistence_status": {
            // Ignore draft turns, stale acknowledgments and duplicate messages.
            if (
              connection.pendingConfirmedTurn == null ||
              message.turn_number !== connection.pendingConfirmedTurn ||
              typeof message.saved !== "boolean"
            ) {
              break;
            }

            connection.pendingConfirmedTurn = null;
            setHistorySaved(message.saved);

            setHistoryNotice(
              message.saved
                ? "Report saved to the database. You can view it in Crop Reports."
                : "Could not save the report to the database. Export a copy before leaving."
            );
            break;
          }

          case "audio_ready":
            if (
              message.content_type !== "audio/wav" ||
              message.size_bytes > 32 * 1024 * 1024
            ) {
              throw new Error("Unsupported audio response.");
            }

            connection.pendingAudio = message;
            break;

          case "audio_unavailable":
            clearAudio();
            setAudioNotice(
              "Voice playback unavailable. Read the assistant response."
            );
            break;

          case "turn_done":
            // Older servers or disabled persistence may omit the acknowledgment.
            finishUnacknowledgedSave(connection);
            updatePhase("ready");
            break;

          case "error":
            finishUnacknowledgedSave(connection);
            releaseMicrophone(connection);

            connection.pendingAudio = null;

            setError(
              message.message || "Voice processing failed."
            );

            updatePhase("ready");
            break;

          case "pong":
            break;

          default:
            break;
        }
      } catch (err) {
        fail(
          connection,
          err.message || "Invalid server response."
        );
      }
    };

    ws.onerror = () => {
      fail(
        connection,
        "Could not connect to the Aethrix backend."
      );
    };

    ws.onclose = () => {
      fail(
        connection,
        "Voice connection closed. Start a new session to continue."
      );
    };
  }

  // ========================================
  // MICROPHONE STREAMING
  // ========================================

  async function startRecording() {
    const connection = connectionRef.current;

    if (
      !connection ||
      connection.phase !== "ready" ||
      confirmed
    ) {
      return;
    }

    setError("");
    clearAudio();

    connection.phase = "preparing";
    setStatus("preparing");

    const capture = {};

    connection.capture = capture;

    const stillActive = () =>
      connectionRef.current === connection &&
      connection.capture === capture;

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Microphone access requires localhost or HTTPS."
        );
      }

      const AudioContextClass =
        window.AudioContext ||
        window.webkitAudioContext;

      if (!AudioContextClass) {
        throw new Error("Web Audio is not supported.");
      }

      const context = new AudioContextClass({
        sampleRate: 16000,
      });

      capture.context = context;

      if (
        context.sampleRate !== 16000 ||
        !context.audioWorklet
      ) {
        throw new Error(
          "This browser does not support the required 16 kHz audio input."
        );
      }

      await context.resume();

      if (!stillActive()) return;

      const media =
        await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

      if (!stillActive()) {
        media.getTracks().forEach((track) => {
          track.stop();
        });
        return;
      }

      capture.media = media;

      const workletUrl = URL.createObjectURL(
        new Blob(
          [PCM_WORKLET],
          { type: "application/javascript" }
        )
      );

      try {
        await context.audioWorklet.addModule(workletUrl);
      } finally {
        URL.revokeObjectURL(workletUrl);
      }

      if (!stillActive()) return;

      capture.source =
        context.createMediaStreamSource(media);

      capture.node = new AudioWorkletNode(
        context,
        "aethrix-pcm",
        {
          channelCount: 1,
          channelCountMode: "explicit",
          outputChannelCount: [1],
        }
      );

      capture.gain = context.createGain();
      capture.gain.gain.value = 0;

      capture.node.port.onmessage = (event) => {
        if (
          !stillActive() ||
          connection.phase !== "recording"
        ) {
          return;
        }

        const chunk = event.data;

        if (!(chunk instanceof ArrayBuffer)) return;

        if (
          connection.ws.readyState !== WebSocket.OPEN ||
          connection.ws.bufferedAmount > 131072
        ) {
          fail(connection, "Voice connection is too slow.");
          return;
        }

        if (
          connection.bytesSent + chunk.byteLength >
          928000
        ) {
          stopRecording(connection);
          return;
        }

        try {
          connection.ws.send(chunk);

          connection.bytesSent += chunk.byteLength;
        } catch {
          fail(connection, "Could not send microphone audio.");
        }
      };

      sendJSON(connection, {
        type: "audio_start",
      });

    } catch (err) {
      if (!stillActive()) return;

      releaseMicrophone(connection);

      connection.phase = "ready";

      setStatus("ready");
      setError(
        err.message || "Microphone access failed."
      );
    }
  }

  function stopRecording(
    connection = connectionRef.current
  ) {
    if (
      !connection ||
      connection.phase !== "recording"
    ) {
      return;
    }

    connection.phase = "processing";

    releaseMicrophone(connection);

    setStatus("processing");

    try {
      sendJSON(connection, {
        type: "audio_end",
      });
    } catch (err) {
      fail(connection, err.message);
    }
  }

  function cancelRecording() {
    const connection = connectionRef.current;

    if (
      !connection ||
      !["recording", "preparing"].includes(
        connection.phase
      )
    ) {
      return;
    }

    releaseMicrophone(connection);

    connection.phase = "ready";

    setStatus("ready");

    try {
      sendJSON(connection, {
        type: "audio_cancel",
      });
    } catch (err) {
      fail(connection, err.message);
    }
  }

  // ========================================
  // TEXT INPUT
  // ========================================

  function sendText(event) {
    event.preventDefault();

    const connection = connectionRef.current;
    const value = text.trim();

    if (
      !connection ||
      connection.phase !== "ready" ||
      confirmed ||
      !value
    ) {
      return;
    }

    clearAudio();
    setError("");

    try {
      sendJSON(connection, {
        type: "text",
        text: value,
      });

      connection.phase = "processing";

      setText("");
      setStatus("processing");
    } catch (err) {
      fail(connection, err.message);
    }
  }

  // ========================================
  // EXPORT CONFIRMED REPORT
  // ========================================

  async function exportReport(format) {
    if (!confirmed || !lastTurn || completedFields !== FIELDS.length || exporting) return;

    setExportError("");
    setExporting(true);
    try {
      await downloadConfirmedReport(format, lastTurn);
    } catch (err) {
      console.error("Aethrix report export failed", err);
      setExportError(`Could not export ${format.toUpperCase()}. Please try again.`);
    } finally {
      setExporting(false);
    }
  }

  const statusLabels = {
    disconnected: "Not connected",
    connecting: "Connecting...",
    ready: "Connected",
    preparing: "Preparing microphone...",
    recording: "Listening...",
    processing: "Processing report...",
  };

  // ========================================
  // DEDICATED ASSISTANT WORKSPACE
  // ========================================

  return (
    <div className={`ca-page${embedded ? " ca-embedded" : ""}`}>
      <style>{STYLES}</style>

      {/* HEADER */}

      {!embedded && (
        <header className="ca-header">
          <Link
            to="/dashboard"
            className="ca-back"
          >
            <ArrowLeft size={18} />
            <span>Dashboard</span>
          </Link>

          <Link
            to="/dashboard"
            className="ca-brand"
          >
            <span className="ca-brand-icon">
              <Sprout size={25} />
            </span>

            <span>
              AETHRIX
              <small>VOICE FOR THE FIELD</small>
            </span>
          </Link>

          <UserButton />
        </header>
      )}

      <div className="ca-container">

        {/* PAGE HEADING */}

        <div className="ca-heading">
          <div>
            <span className="ca-eyebrow">
              <Sprout size={15} />
              FIELD ASSISTANT
            </span>

            <Heading className="ca-heading-title">Create a crop-health report</Heading>

            <p>
              Speak naturally in your preferred language
              and review your structured field report.
            </p>
          </div>

          <button
            type="button"
            className="ca-button ca-outline"
            onClick={resetReport}
            disabled={busy}
          >
            <RotateCcw size={17} />
            New report
          </button>
        </div>

        {/* CONNECTION TOOLBAR */}

        <div className="ca-toolbar">
          <label className="ca-language">
            <Globe2 size={19} />

            <select
              aria-label="Spoken language"
              value={language}
              disabled={status !== "disconnected"}
              onChange={(event) => {
                setLanguage(event.target.value);
              }}
            >
              {LANGUAGES.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <div
            className={
              "ca-connection " +
              (connected ? "ca-online" : "")
            }
            role="status"
          >
            {connected ? (
              <Wifi size={17} />
            ) : (
              <WifiOff size={17} />
            )}

            {statusLabels[status]}
          </div>

          {status === "disconnected" ? (
            <button
              type="button"
              className="ca-button ca-primary"
              disabled={!isLoaded || !isSignedIn}
              onClick={connectAssistant}
            >
              <AudioLines size={18} />
              Connect assistant
            </button>
          ) : (
            <button
              type="button"
              className="ca-button ca-outline"
              onClick={disconnect}
            >
              Disconnect
            </button>
          )}
        </div>

        {/* SAFETY NOTICE */}

        <div className="ca-notice">
          <ShieldCheck size={21} />

          <span>
            Hackathon prototype. Use synthetic crop
            information only. Do not provide private
            farmer details.
          </span>
        </div>

        {error && (
          <div className="ca-error" role="alert">
            <CircleAlert size={21} />
            <span>{error}</span>
          </div>
        )}

        {escalation?.requires_escalation && (
          <div className="ca-urgent" role="alert">
            <CircleAlert size={26} />

            <div>
              <strong>
                Contact your local agriculture officer now.
              </strong>

              <p>
                A prototype escalation rule matched.
                Do not wait for the report to be complete.
              </p>
            </div>
          </div>
        )}

        {/* MAIN WORKSPACE */}

        <div className="ca-grid">

          {/* LEFT: VOICE ASSISTANT */}

          <section className="ca-card">
            <div className="ca-card-header">
              <div>
                <span className="ca-eyebrow">
                  01 / VOICE INPUT
                </span>

                <h2>Voice assistant</h2>
              </div>

              <AudioLines size={24} />
            </div>

            <div className="ca-microphone-panel">
              <div
                aria-hidden="true"
                className={
                  "ca-wave " +
                  (status === "recording"
                    ? "ca-wave-active"
                    : "")
                }
              >
                {Array.from(
                  { length: 29 },
                  (_, index) => (
                    <span
                      key={index}
                      style={{
                        height: `${
                          8 +
                          Math.abs(
                            Math.sin(index * 1.35) *
                            Math.cos(index * 0.28)
                          ) * 44
                        }px`,
                        animationDelay:
                          `${index * 35}ms`,
                      }}
                    />
                  )
                )}
              </div>

              <button
                type="button"
                className={
                  "ca-mic " +
                  (status === "recording"
                    ? "ca-recording"
                    : "")
                }
                disabled={
                  confirmed ||
                  !["ready", "recording"].includes(status)
                }
                onClick={
                  status === "recording"
                    ? () => stopRecording()
                    : startRecording
                }
                aria-label={
                  status === "recording"
                    ? "Stop recording"
                    : "Start recording"
                }
              >
                {status === "recording" ? (
                  <Square
                    size={27}
                    fill="currentColor"
                  />
                ) : (
                  <Mic size={34} />
                )}
              </button>

              <h3>
                {confirmed
                  ? "Report confirmed"
                  : status === "recording"
                    ? "Listening to you..."
                    : status === "processing"
                      ? "Preparing your report..."
                      : status === "preparing"
                        ? "Preparing microphone..."
                        : connected
                          ? "Tap to speak"
                          : "Connect to get started"}
              </h3>

              <p>
                {status === "recording"
                  ? "Tap again to finish recording."
                  : "Speak naturally for up to 28 seconds."}
              </p>

              {["preparing", "recording"].includes(
                status
              ) && (
                <button
                  type="button"
                  className="ca-button ca-outline"
                  onClick={cancelRecording}
                >
                  Cancel recording
                </button>
              )}
            </div>

            {/* CONVERSATION */}

            <div className="ca-conversation-heading">
              <h3>Conversation</h3>

              <span>
                {messages.length} messages
              </span>
            </div>

            <div
              className="ca-messages"
              ref={messagesRef}
              role="log"
              aria-live="polite"
            >
              {messages.length === 0 && (
                <div className="ca-empty">
                  <AudioLines size={30} />

                  <p>
                    Your conversation and assistant
                    responses will appear here.
                  </p>
                </div>
              )}

              {messages.map((message, index) => (
                <div
                  key={index}
                  className={
                    "ca-message " +
                    (
                      message.role === "farmer"
                        ? "ca-farmer"
                        : "ca-assistant"
                    )
                  }
                >
                  <small>
                    {message.role === "farmer"
                      ? "You"
                      : "Aethrix"}
                  </small>

                  <p>{message.text}</p>
                </div>
              ))}
            </div>

            {/* TEXT FALLBACK */}

            <form
              className="ca-text-form"
              onSubmit={sendText}
            >
              <input
                type="text"
                placeholder="Or type your crop concern..."
                aria-label="Crop concern or correction"
                value={text}
                maxLength={3000}
                disabled={
                  status !== "ready" || confirmed
                }
                onChange={(event) => {
                  setText(event.target.value);
                }}
              />

              <button
                type="submit"
                className="ca-send"
                aria-label="Send message"
                disabled={
                  status !== "ready" ||
                  confirmed ||
                  !text.trim()
                }
              >
                <Send size={19} />
              </button>
            </form>

            {/* AI SPEECH PLAYBACK */}

            {audioUrl && (
              <div className="ca-audio">
                <span>
                  <Volume2 size={18} />
                  Assistant voice response
                </span>

                <audio
                  ref={audioPlayerRef}
                  src={audioUrl}
                  controls
                  preload="auto"
                  aria-label="Assistant voice response"
                  onPlaying={() => setAudioNotice("")}
                  onError={() => {
                    setAudioNotice(
                      "Voice audio could not be played. Read the assistant response."
                    );
                  }}
                />
              </div>
            )}

            {audioNotice && (
              <p className="ca-helper">
                {audioNotice}
              </p>
            )}
          </section>

          {/* RIGHT: STRUCTURED REPORT */}

          <section className="ca-card">
            <div className="ca-card-header">
              <div>
                <span className="ca-eyebrow">
                  02 / STRUCTURED DATA
                </span>

                <h2>Crop-health report</h2>
              </div>

              <span
                className={
                  "ca-status " +
                  (
                    confirmed
                      ? "ca-confirmed"
                      : ""
                  )
                }
              >
                {confirmed ? (
                  <CheckCircle2 size={15} />
                ) : (
                  <ClipboardList size={15} />
                )}

                {confirmed ? "Confirmed" : "Draft"}
              </span>
            </div>

            {/* REPORT PROGRESS */}

            <div className="ca-progress-heading">
              <span>Report completeness</span>
              <strong>{progress}%</strong>
            </div>

            <div
              className="ca-progress"
              role="progressbar"
              aria-label="Report completeness"
              aria-valuemin={0}
              aria-valuemax={6}
              aria-valuenow={completedFields}
            >
              <div
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="ca-helper">
              {completedFields} of 6 fields completed
            </p>

            {/* SIX REPORT FIELDS */}

            <div className="ca-fields">
              {FIELDS.map(([key, label]) => (
                <div
                  className={
                    "ca-field " +
                    (
                      nextField === key
                        ? "ca-field-next"
                        : ""
                    )
                  }
                  key={key}
                >
                  <span>{label}</span>

                  <strong
                    className={
                      report[key]
                        ? ""
                        : "ca-missing"
                    }
                  >
                    {report[key] || "Not provided"}
                  </strong>
                </div>
              ))}
            </div>

            {/* ESCALATION RESULT */}

            <div
              className={
                "ca-escalation " +
                (
                  escalation?.requires_escalation
                    ? "ca-escalation-danger"
                    : ""
                )
              }
              role="status"
            >
              {escalation?.requires_escalation ? (
                <CircleAlert size={23} />
              ) : (
                <ShieldCheck size={23} />
              )}

              <div>
                <strong>
                  {escalation?.requires_escalation
                    ? "Urgent attention required"
                    : escalation
                      ? "No escalation rule matched"
                      : "Escalation not assessed"}
                </strong>

                <p>
                  {escalation?.requires_escalation
                    ? "Contact your local agriculture officer now."
                    : escalation
                      ? "This does not establish that your crop is healthy."
                      : "Describe the crop symptoms to check for warning signs."}
                </p>

                {escalation?.reasons?.length > 0 && (
                  <ul>
                    {escalation.reasons.map(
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

            {/* CONFIRMATION */}

            <div className="ca-confirmation">
              <h3>Review your report</h3>

              <p>
                {confirmed
                  ? "Your report is confirmed. You can export a copy."
                  : completedFields === 6
                    ? "Review the details and confirm or correct them using voice or text."
                    : "Provide the missing details to complete your crop-health report."}
              </p>
            </div>

            {confirmed && historyNotice && (
              <div className="ca-confirmation" role="status">
                <p>{historyNotice}</p>
                {historySaved && <Link to="/dashboard?view=reports" className="ca-button ca-outline">View Crop Reports</Link>}
              </div>
            )}

            <div className="ca-export-section">
              <h3>Export crop report</h3>
              <div className="ca-export-options" aria-label="Report download formats">
                {[["pdf", "PDF"], ["txt", "TXT"], ["csv", "CSV"]].map(([format, label]) => (
                  <button
                    key={format}
                    type="button"
                    className={`ca-button ${format === "pdf" ? "ca-primary" : "ca-outline"}`}
                    disabled={!confirmed || completedFields !== FIELDS.length || exporting}
                    onClick={() => exportReport(format)}
                    aria-label={`Download crop report as ${label}`}
                  >
                    <ArrowDownToLine size={16} />
                    {label}
                  </button>
                ))}
              </div>
              <p className="ca-helper" role="status">
                {exporting ? "Preparing download..." : confirmed ? "Choose PDF, plain text or CSV." : "Complete and confirm the report to enable downloads."}
              </p>
              {exportError && <p className="ca-export-error" role="alert">{exportError}</p>}
            </div>

            <p className="ca-disclaimer">
              Reporting and referral only. No diagnosis,
              pesticide or treatment advice. Confirmed synthetic reports can be
              stored in the server database when persistence is enabled.
              Export a copy if database storage is not confirmed.
            </p>
          </section>
        </div>

        {!embedded && (
          <footer className="ca-footer">
            <span>AETHRIX · Hack Odisha 6.0</span>
            <span>PS1 Agriculture · Voice for the Field</span>
          </footer>
        )}
      </div>
    </div>
  );
}

// ==========================================
// COMPONENT-SCOPED CSS
// ==========================================

const STYLES = `
.ca-page {
  --ca-green: #204b36;
  --ca-dark: #173c2c;
  --ca-muted: #68766b;
  --ca-line: #dce2d7;
  min-height: 100vh;
  background: #f7f6f0;
  color: #263e30;
  font-family: inherit;
}

.ca-page * {
  box-sizing: border-box;
}

.ca-header {
  min-height: 82px;
  padding: 16px 5%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  background: #fffefa;
  border-bottom: 1px solid var(--ca-line);
}

.ca-back,
.ca-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--ca-green);
  text-decoration: none;
  font-weight: 700;
}

.ca-brand {
  font-size: 23px;
  letter-spacing: 2px;
}

.ca-brand small {
  display: block;
  margin-top: 4px;
  font-size: 9px;
  letter-spacing: 1.5px;
  color: var(--ca-muted);
}

.ca-brand-icon {
  display: grid;
  place-items: center;
  width: 47px;
  height: 47px;
  border-radius: 12px;
  background: var(--ca-green);
  color: white;
}

.ca-container {
  max-width: 1440px;
  margin: auto;
  padding: 38px 5% 0;
}

.ca-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin-bottom: 26px;
}

.ca-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #55765b;
  font-size: 11px;
  letter-spacing: 1.8px;
  font-weight: 750;
}

.ca-page .ca-heading-title {
  margin: 10px 0 12px;
  font-size: clamp(30px, 4vw, 48px);
  line-height: 1.15;
  font-family: Georgia, serif;
  font-weight: 500;
  color: var(--ca-dark);
}

.ca-heading p {
  color: var(--ca-muted);
  font-size: 15px;
  line-height: 1.7;
  margin: 0;
}

.ca-button {
  border: 1px solid var(--ca-line);
  border-radius: 9px;
  min-height: 44px;
  padding: 11px 17px;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  cursor: pointer;
}

.ca-primary {
  background: var(--ca-green);
  color: white;
  border-color: var(--ca-green);
}

.ca-primary:hover:not(:disabled) {
  background: var(--ca-dark);
}

.ca-outline {
  background: #fffefa;
  color: var(--ca-green);
}

.ca-outline:hover:not(:disabled) {
  background: #edf1e7;
}

.ca-page button:disabled {
  opacity: .48;
  cursor: not-allowed;
}

.ca-page button:focus-visible,
.ca-page a:focus-visible,
.ca-page input:focus-visible,
.ca-page select:focus-visible {
  outline: 3px solid #91ad83;
  outline-offset: 3px;
}

.ca-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px;
  background: #fffefa;
  border: 1px solid var(--ca-line);
  border-radius: 12px;
  margin-bottom: 15px;
}

.ca-language {
  display: flex;
  align-items: center;
  gap: 9px;
  border: 1px solid var(--ca-line);
  padding: 0 12px;
  border-radius: 8px;
  color: var(--ca-green);
}

.ca-language select {
  background: transparent;
  color: var(--ca-green);
  border: none;
  min-height: 42px;
  font-size: 14px;
  padding: 8px;
}

.ca-connection {
  margin-right: auto;
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--ca-muted);
  font-size: 13px;
}

.ca-online {
  color: #327446;
}

.ca-notice,
.ca-error,
.ca-urgent {
  padding: 14px 17px;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  border-radius: 10px;
  margin-bottom: 18px;
  font-size: 13px;
  line-height: 1.65;
}

.ca-notice {
  background: #eaf0e3;
  border: 1px solid #dce6d5;
  color: #466448;
}

.ca-error,
.ca-urgent {
  background: #fff0e9;
  border: 1px solid #edc7b8;
  color: #a13927;
}

.ca-notice svg,
.ca-error svg,
.ca-urgent svg,
.ca-escalation svg {
  flex-shrink: 0;
}

.ca-urgent p {
  margin: 5px 0 0;
}

.ca-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr);
  gap: 22px;
  align-items: start;
}

.ca-card {
  min-width: 0;
  background: #fffefa;
  border: 1px solid var(--ca-line);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 5px 24px #234b3507;
}

.ca-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 22px;
  color: var(--ca-green);
}

.ca-card-header h2 {
  font-family: inherit;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: -.6px;
  margin: 7px 0 0;
  color: var(--ca-dark);
}

.ca-microphone-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  background: #f0f3e9;
  border: 1px solid #e1e7da;
  border-radius: 13px;
  padding: 23px 15px;
  text-align: center;
}

.ca-wave {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 5px;
  width: 100%;
  height: 56px;
  overflow: hidden;
}

.ca-wave span {
  width: 4px;
  flex-shrink: 0;
  border-radius: 8px;
  background: #8cab82;
}

.ca-wave-active span {
  animation: ca-pulse .65s ease-in-out infinite alternate;
}

@keyframes ca-pulse {
  from { transform: scaleY(.35); }
  to { transform: scaleY(1); }
}

.ca-mic {
  display: grid;
  place-items: center;
  width: 84px;
  height: 84px;
  border: none;
  border-radius: 50%;
  background: var(--ca-green);
  color: white;
  cursor: pointer;
  box-shadow: 0 0 0 8px #dce8d5;
  margin: 8px;
}

.ca-recording {
  background: #b34337;
  box-shadow: 0 0 0 8px #f2d8ce;
}

.ca-page h3 {
  font-size: 16px;
  font-weight: 700;
  margin: 0;
}

.ca-microphone-panel p {
  margin: 0;
  font-size: 13px;
  color: var(--ca-muted);
  line-height: 1.6;
}

.ca-conversation-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin: 25px 0 12px;
}

.ca-conversation-heading span {
  color: var(--ca-muted);
  font-size: 11px;
}

.ca-messages {
  height: 270px;
  overflow-y: auto;
  padding: 12px;
  border: 1px solid var(--ca-line);
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #fafbf6;
}

.ca-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 12px;
  color: var(--ca-muted);
  text-align: center;
  font-size: 13px;
  padding: 16px;
}

.ca-message {
  max-width: 91%;
  padding: 12px 14px;
  border-radius: 11px;
  overflow-wrap: anywhere;
}

.ca-message small {
  display: block;
  margin-bottom: 5px;
  font-size: 11px;
  font-weight: 750;
}

.ca-message p {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
}

.ca-farmer {
  align-self: flex-end;
  background: var(--ca-green);
  color: white;
}

.ca-assistant {
  align-self: flex-start;
  background: #e8ede2;
  color: #304c36;
}

.ca-text-form {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.ca-text-form input {
  flex: 1;
  min-width: 0;
  min-height: 46px;
  padding: 12px;
  font: inherit;
  font-size: 13px;
  color: #263e30;
  border: 1px solid var(--ca-line);
  border-radius: 9px;
  background: white;
}

.ca-send {
  width: 47px;
  min-height: 46px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 9px;
  background: var(--ca-green);
  color: white;
  cursor: pointer;
}

.ca-audio {
  margin-top: 18px;
}

.ca-audio span {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--ca-green);
  margin-bottom: 10px;
}

.ca-audio audio {
  width: 100%;
}

.ca-status {
  background: #efeee6;
  color: #737263;
  border-radius: 20px;
  padding: 7px 11px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 650;
}

.ca-confirmed {
  color: #276642;
  background: #e4f0e2;
}

.ca-progress-heading {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  margin-bottom: 10px;
}

.ca-progress {
  height: 8px;
  background: #e6eadf;
  border-radius: 20px;
  overflow: hidden;
}

.ca-progress > div {
  height: 100%;
  background: #467b4b;
  border-radius: 20px;
  transition: width .25s ease;
}

.ca-helper {
  font-size: 12px;
  color: var(--ca-muted);
  margin: 9px 0;
}

.ca-fields {
  margin: 21px 0;
}

.ca-field {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 15px;
  padding: 16px 9px;
  border-bottom: 1px solid #e8ebe2;
  font-size: 13px;
}

.ca-field > span {
  color: var(--ca-muted);
}

.ca-field strong {
  text-align: right;
  max-width: 60%;
  overflow-wrap: anywhere;
  font-weight: 650;
}

.ca-field-next {
  background: #f3f4e7;
  border-radius: 5px;
}

.ca-missing {
  color: #929b8e;
  font-weight: 400 !important;
}

.ca-escalation {
  display: flex;
  gap: 11px;
  padding: 16px;
  background: #edf1e8;
  border: 1px solid #dce6d5;
  border-radius: 10px;
  color: #426448;
}

.ca-escalation-danger {
  background: #fff0e9;
  border-color: #efcabc;
  color: #a13927;
}

.ca-escalation strong {
  font-size: 14px;
}

.ca-escalation p,
.ca-escalation li {
  font-size: 12px;
  line-height: 1.65;
}

.ca-escalation p {
  margin: 6px 0 0;
}

.ca-escalation ul {
  padding-left: 17px;
  margin-bottom: 0;
}

.ca-confirmation {
  margin: 24px 0 18px;
}

.ca-confirmation p,
.ca-disclaimer {
  font-size: 13px;
  line-height: 1.7;
  color: var(--ca-muted);
}

.ca-full {
  width: 100%;
}

.ca-export-section h3 {
  margin: 0 0 10px;
  font-size: 15px;
  color: var(--ca-dark);
}

.ca-export-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.ca-export-options .ca-button {
  min-width: 0;
  padding: 10px 5px;
  gap: 5px;
}

.ca-export-options svg {
  flex-shrink: 0;
}

.ca-export-error {
  font-size: 13px;
  color: #a13927;
}

@media (max-width: 360px) {
  .ca-export-options {
    grid-template-columns: 1fr;
  }
}

.ca-disclaimer {
  font-size: 11px;
  margin-top: 16px;
}

.ca-footer {
  border-top: 1px solid var(--ca-line);
  margin-top: 32px;
  padding: 20px 0;
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  color: var(--ca-muted);
  font-size: 11px;
}

@media (max-width: 900px) {
  .ca-grid {
    grid-template-columns: 1fr;
  }

  .ca-container {
    padding: 28px 4% 0;
  }
}

@media (max-width: 600px) {
  .ca-header {
    padding: 13px 4%;
    gap: 10px;
  }

  .ca-brand {
    font-size: 16px;
    letter-spacing: 1.5px;
  }

  .ca-brand-icon {
    width: 38px;
    height: 38px;
  }

  .ca-brand small {
    font-size: 7px;
  }

  .ca-back span {
    display: none;
  }

  .ca-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .ca-toolbar {
    gap: 10px;
  }

  .ca-toolbar .ca-button {
    width: 100%;
  }

  .ca-card {
    padding: 17px;
  }

  .ca-card-header h2 {
    font-size: 19px;
  }

  .ca-field {
    font-size: 12px;
  }

  .ca-wave {
    gap: 3px;
  }

  .ca-messages {
    height: 230px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ca-wave-active span {
    animation: none;
  }

  .ca-progress > div {
    transition: none;
  }
}

/* Dashboard embedding: use the existing dashboard chrome. */
.ca-page.ca-embedded {
  min-height: 0;
  min-width: 0;
  background: transparent;
  container-type: inline-size;
}

.ca-embedded .ca-container {
  max-width: none;
  margin: 0;
  padding: 0;
}

.ca-embedded .ca-heading-title {
  font-size: clamp(26px, 3.2vw, 40px);
  margin: 8px 0 10px;
}

.ca-embedded .ca-card {
  padding: clamp(15px, 2vw, 24px);
}

.ca-embedded .ca-card-header h2 {
  margin: 7px 0 0;
}

.ca-embedded .ca-helper {
  margin: 9px 0;
}

.ca-embedded .ca-disclaimer {
  margin-top: 16px;
}

.ca-embedded .ca-confirmation p {
  margin-top: 8px;
}

.ca-embedded .ca-escalation p,
.ca-embedded .ca-urgent p {
  margin-top: 6px;
}

@container (max-width: 790px) {
  .ca-embedded .ca-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@container (max-width: 510px) {
  .ca-embedded .ca-heading {
    flex-direction: column;
    align-items: flex-start;
  }
  .ca-embedded .ca-toolbar .ca-button {
    width: 100%;
  }
  .ca-embedded .ca-wave {
    gap: 3px;
  }
}
`;
