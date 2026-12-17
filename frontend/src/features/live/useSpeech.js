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
  // Chrome needs a moment after start() before it hears anything; words said earlier are lost.
  const [ready, setReady] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const recognition = useRef(null);
  const wanted = useRef(false); // Chrome stops after a silence; restart while the user wants it on
  const onPhraseRef = useRef(onPhrase);
  const draft = useRef({ latest: "", longest: "" }); // what Chrome shows before it finalises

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
    rec.onaudiostart = () => setReady(true);
    rec.onresult = (event) => {
      let partial = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          // `draft` = the longest version Chrome showed while you spoke; it reveals dropped words.
          onPhraseRef.current(text, { draft: draft.current.longest });
          draft.current = { latest: "", longest: "" };
        } else partial += text;
      }
      if (partial) {
        draft.current.latest = partial;
        if (partial.length > draft.current.longest.length) draft.current.longest = partial;
      }
      setInterim(partial);
    };
    rec.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      setError(ERRORS[event.error] || `Speech error: ${event.error}`);
      if (event.error in ERRORS) wanted.current = false;
    };
    rec.onend = () => {
      setReady(false); // also between Chrome's automatic restarts
      // Chrome drops words it hadn't finalised when a session ends; keep them instead.
      const unfinished = draft.current.latest.trim();
      draft.current = { latest: "", longest: "" };
      if (unfinished) onPhraseRef.current(unfinished, { rescued: true });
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

  return { supported: Boolean(Recognition), listening, ready, interim, error, start, stop };
}
