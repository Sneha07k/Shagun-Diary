import { useEffect, useRef, useState } from "react";

// Browser speech recognition (Chrome / Android Chrome; free, no AWS).
// Amazon Transcribe would need the AWS paid plan, so live mode uses this.
const Recognition = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);

const ERRORS = {
  "not-allowed": "Microphone permission was denied. Allow it in the browser and try again.",
  "service-not-allowed": "Speech recognition is blocked in this browser.",
  network: "Speech recognition needs an internet connection.",
  "audio-capture": "No microphone found.",
};

export function useSpeech({ lang, onPhrase }) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const recognition = useRef(null);
  const wanted = useRef(false); // Chrome stops after a silence; restart while the user wants it on
  const onPhraseRef = useRef(onPhrase);

  useEffect(() => {
    onPhraseRef.current = onPhrase;
  }, [onPhrase]);

  useEffect(() => () => {
    wanted.current = false;
    recognition.current?.abort();
  }, []);

  function start() {
    if (!Recognition || wanted.current) return;
    const rec = new Recognition();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let partial = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) onPhraseRef.current(text);
        else partial += text;
      }
      setInterim(partial);
    };
    rec.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      setError(ERRORS[event.error] || `Speech error: ${event.error}`);
      if (event.error in ERRORS) wanted.current = false;
    };
    rec.onend = () => {
      if (wanted.current) rec.start();
      else {
        setListening(false);
        setInterim("");
      }
    };
    recognition.current = rec;
    wanted.current = true;
    setError("");
    setListening(true);
    rec.start();
  }

  function stop() {
    wanted.current = false;
    recognition.current?.stop();
  }

  return { supported: Boolean(Recognition), listening, interim, error, start, stop };
}
