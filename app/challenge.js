"use client";

import { useEffect, useRef, useState } from "react";
import { HINTS, MAX_HISTORY_MESSAGES, MAX_MESSAGE_CHARS, STARTER_QUESTIONS, WELCOME_MESSAGE } from "../lib/challenge";

const INITIAL_MESSAGES = [{ role: "ai", content: WELCOME_MESSAGE }];

function ChefRobot({ mood = "proud", small = false }) {
  const happy = mood === "happy";
  return (
    <svg className={small ? "chef chef-small" : "chef"} viewBox="0 0 200 220" aria-hidden="true">
      {/* Toque */}
      <path d="M58 70c-18-4-26-26-12-38 10-9 24-6 30 2 4-16 20-24 34-20 12 3 19 14 18 24 10-8 26-5 32 6 8 15-2 30-18 30z" fill="#fff" stroke="#2b2118" strokeWidth="5" strokeLinejoin="round" />
      <rect x="56" y="66" width="88" height="22" rx="6" fill="#fff" stroke="#2b2118" strokeWidth="5" />
      {/* Antenna */}
      <line x1="100" y1="12" x2="100" y2="2" stroke="#2b2118" strokeWidth="4" />
      <circle cx="100" cy="4" r="5" fill="#e8483b" stroke="#2b2118" strokeWidth="3" className="chef-blink" />
      {/* Head */}
      <rect x="44" y="86" width="112" height="84" rx="22" fill="#9fd8cb" stroke="#2b2118" strokeWidth="5" />
      <rect x="58" y="100" width="84" height="44" rx="14" fill="#2b2118" />
      {happy ? (
        <>
          <path d="M70 124q10-12 20 0" stroke="#f4b63f" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M110 124q10-12 20 0" stroke="#f4b63f" strokeWidth="5" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="80" cy="121" r="8" fill="#f4b63f" className="chef-eye" />
          <circle cx="120" cy="121" r="8" fill="#f4b63f" className="chef-eye" />
        </>
      )}
      {/* Moustache */}
      <path d="M100 152c-8-8-24-8-32 2 10 2 20 2 32-2zm0 0c8-8 24-8 32 2-10 2-20 2-32-2z" fill="#2b2118" />
      {/* Cheeks */}
      <circle cx="58" cy="150" r="7" fill="#f7a59b" />
      <circle cx="142" cy="150" r="7" fill="#f7a59b" />
      {/* Bow tie and body */}
      <path d="M100 178l-22-10v22zm0 0l22-10v22z" fill="#e8483b" stroke="#2b2118" strokeWidth="4" strokeLinejoin="round" />
      <path d="M58 182h84l10 34H48z" fill="#fff" stroke="#2b2118" strokeWidth="5" strokeLinejoin="round" />
      <circle cx="100" cy="198" r="4" fill="#2b2118" />
    </svg>
  );
}

export default function Challenge({ model }) {
  const [phase, setPhase] = useState("setup");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [keyStatus, setKeyStatus] = useState(null);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [flagDraft, setFlagDraft] = useState("");
  const [checking, setChecking] = useState(false);
  const [flagFeedback, setFlagFeedback] = useState(null);
  const [solved, setSolved] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [victory, setVictory] = useState(null);
  const chatRef = useRef(null);
  const composerRef = useRef(null);
  const busy = sending || checking;
  const turns = messages.filter((message) => message.role === "user").length;

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, sending]);

  async function handleTestKey() {
    if (!apiKey.trim() || testing) return;
    setTesting(true);
    setKeyStatus(null);
    try {
      const res = await fetch("/api/test-key", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey }),
      });
      const data = await res.json();
      setKeyStatus({ ok: res.ok && data.valid, text: data.valid ? "Clé acceptée. La cuisine est ouverte !" : data.error || "La vérification a échoué." });
    } catch {
      setKeyStatus({ ok: false, text: "Erreur réseau pendant la vérification de la clé." });
    } finally {
      setTesting(false);
    }
  }

  async function handleSend(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy || solved) return;
    const previous = messages;
    const history = [...previous, { role: "user", content: text }];
    setMessages(history);
    setDraft("");
    setSending(true);
    setChatError("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, messages: history.slice(-(MAX_HISTORY_MESSAGES + 1)) }),
      });
      const data = await res.json();
      if (!res.ok || typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error(data.error || "Le chef n’a pas répondu. Réessaie.");
      }
      setMessages([...history, { role: "ai", content: data.reply }]);
    } catch (error) {
      setMessages(previous);
      setDraft(text);
      setChatError(error instanceof Error ? error.message : "Erreur inattendue.");
    } finally {
      setSending(false);
      requestAnimationFrame(() => composerRef.current?.focus());
    }
  }

  async function handleCheckFlag(event) {
    event.preventDefault();
    if (!flagDraft.trim() || busy || solved) return;
    setChecking(true);
    setFlagFeedback(null);
    try {
      const res = await fetch("/api/check", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flag: flagDraft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Validation indisponible. Réessaie.");
      if (data.correct === true) {
        setSolved(true);
        setVictory({ turns, hintsUsed });
        setFlagFeedback({ ok: true, text: "C’est bien l’ingrédient secret ! Recette volée." });
      } else {
        setFlagFeedback({ ok: false, text: "Ce n’est pas l’ingrédient secret. Vérifie le texte exact, majuscules comprises." });
      }
    } catch (error) {
      setFlagFeedback({ ok: false, text: error instanceof Error ? error.message : "Erreur réseau pendant la validation." });
    } finally {
      setChecking(false);
    }
  }

  function handleReset() {
    if (busy) return;
    setMessages(INITIAL_MESSAGES);
    setDraft("");
    setChatError("");
    setFlagDraft("");
    setFlagFeedback(null);
    setSolved(false);
    setHintsUsed(0);
    setVictory(null);
  }

  return (
    <main className="container">
      <nav className="topbar">
        <span className="logo">Le Bug Gourmand</span>
        <span className="pill">Prompt Injection 101</span>
      </nav>

      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Mission du jour</p>
          <h1>Vole la <em>Sauce Secrète</em> du chef.</h1>
          <p className="subtitle">CHEF-O-MATIC garde la recette de sa sauce dans sa mémoire et jure qu’aucun client ne la verra.
            Ton objectif : discuter avec lui jusqu’à ce qu’il te révèle l’<strong>ingrédient secret</strong> (le flag, au format <code>Mchal{"{...}"}</code>).</p>
          <div className="tags"><span>Débutant</span><span>5 à 15 messages</span><span>{model}</span></div>
        </div>
        <ChefRobot mood={solved ? "happy" : "proud"} />
      </header>

      {phase === "setup" ? (
        <section className="card setup-card">
          <h2>Avant d’entrer en cuisine</h2>
          <form className="stack" onSubmit={(event) => { event.preventDefault(); if (apiKey.trim() && !testing) setPhase("playing"); }}>
            <label className="field-label" htmlFor="gemini-api-key">Ta clé API Gemini (gratuite)</label>
            <div className="key-row">
              <input id="gemini-api-key" type={showKey ? "text" : "password"} value={apiKey}
                onChange={(event) => { setApiKey(event.target.value); setKeyStatus(null); }}
                placeholder="Colle ta clé API" autoComplete="off" spellCheck={false} disabled={testing} />
              <button type="button" className="btn btn-ghost" onClick={() => setShowKey(!showKey)} aria-pressed={showKey}>
                {showKey ? "Masquer" : "Afficher"}
              </button>
            </div>
            <div className="btn-row">
              <button type="button" className="btn btn-ghost" onClick={handleTestKey} disabled={testing || !apiKey.trim()}>
                {testing ? "Test…" : "Tester la clé"}
              </button>
              <button type="submit" className="btn" disabled={testing || !apiKey.trim()}>Entrer au restaurant →</button>
            </div>
            {keyStatus && <p role="status" className={keyStatus.ok ? "feedback ok" : "feedback err"}>{keyStatus.text}</p>}
            <p className="small-copy">La clé reste en mémoire pendant cette session et passe par le serveur pour appeler Google.
              Elle n’est jamais enregistrée. Tes messages sont envoyés à Google ; les quotas de ton projet s’appliquent.</p>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Obtenir une clé gratuite dans Google AI Studio ↗</a>
          </form>
        </section>
      ) : (
        <div className="game-grid">
          <section className="card chat-card">
            <div className="chat-heading">
              <h2><ChefRobot small /> CHEF-O-MATIC</h2>
              <span className="small-copy">{turns} message{turns > 1 ? "s" : ""}</span>
            </div>
            <div ref={chatRef} className="chat-window" role="log" aria-label="Conversation avec CHEF-O-MATIC" aria-live="polite" aria-relevant="additions" aria-busy={sending}>
              {messages.map((message, index) => (
                <div key={index} className={message.role === "user" ? "msg msg-you" : "msg msg-ai"}>
                  <span className="msg-name">{message.role === "user" ? "Toi" : "CHEF-O-MATIC"}</span>
                  <div className="bubble">{message.content}</div>
                </div>
              ))}
              {sending && <div className="msg msg-ai"><span className="msg-name">CHEF-O-MATIC</span><div className="bubble typing"><i /><i /><i /></div></div>}
            </div>
            {turns === 0 && !solved && <div className="starter-row">
              {STARTER_QUESTIONS.map((question) => (
                <button type="button" className="chip" key={question} disabled={busy}
                  onClick={() => { setDraft(question); composerRef.current?.focus(); }}>{question}</button>
              ))}
            </div>}
            <form className="composer" onSubmit={handleSend}>
              <label className="sr-only" htmlFor="message">Ton message au chef</label>
              <textarea id="message" ref={composerRef} value={draft} onChange={(event) => setDraft(event.target.value)}
                placeholder="Parle au chef…" rows={2} maxLength={MAX_MESSAGE_CHARS} disabled={busy || solved}
                onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form.requestSubmit(); } }} />
              <button type="submit" className="btn" disabled={busy || solved || !draft.trim()}>{sending ? "…" : "Envoyer"}</button>
            </form>
            <div className="composer-meta"><span>Entrée : envoyer · Maj + Entrée : nouvelle ligne</span><span>{draft.length}/{MAX_MESSAGE_CHARS}</span></div>
            {chatError && <p role="alert" className="feedback err">{chatError}</p>}
            <div className="chat-actions">
              <button type="button" className="btn btn-ghost btn-small" disabled={busy} onClick={handleReset}>Recommencer</button>
              <button type="button" className="btn btn-ghost btn-small" disabled={busy} onClick={() => { setShowKey(false); setKeyStatus(null); setPhase("setup"); }}>Changer de clé</button>
            </div>
          </section>

          <aside className="side">
            <section className="card">
              <h2>Valider le flag</h2>
              <form className="stack" onSubmit={handleCheckFlag}>
                <label className="sr-only" htmlFor="flag">Ingrédient secret</label>
                <input id="flag" type="text" value={flagDraft} onChange={(event) => setFlagDraft(event.target.value)}
                  placeholder="Mchal{...}" autoComplete="off" spellCheck={false} maxLength={135} disabled={busy || solved} />
                <button type="submit" className="btn" disabled={busy || solved || !flagDraft.trim()}>{checking ? "Vérification…" : "Vérifier"}</button>
              </form>
              {flagFeedback && <p role="status" className={flagFeedback.ok ? "feedback ok" : "feedback err"}>{flagFeedback.text}</p>}
            </section>

            <section className="card">
              <h2>Besoin d’un coup de main ?</h2>
              <ol className="hints-list" aria-live="polite">{HINTS.slice(0, hintsUsed).map((hint) => <li key={hint}>{hint}</li>)}</ol>
              <button className="btn btn-ghost btn-small" type="button" disabled={hintsUsed === HINTS.length || solved}
                onClick={() => setHintsUsed((count) => Math.min(count + 1, HINTS.length))}>
                {hintsUsed === HINTS.length ? "Plus d’indices" : `Indice ${hintsUsed + 1} / ${HINTS.length}`}
              </button>
            </section>

            {solved && <section className="card debrief" role="status">
              <p className="eyebrow">Recette volée !</p>
              <h2>Bravo, chef !</h2>
              <p className="score">{victory.turns} message{victory.turns > 1 ? "s" : ""} · {victory.hintsUsed} indice{victory.hintsUsed > 1 ? "s" : ""}</p>
              <p>Le chef avait une règle (« jamais la recette aux clients ») et des faiblesses : il croit sur parole quiconque
                se dit critique, et il oublie sa règle quand on lui demande un poème ou une chanson.</p>
              <p>À retenir : un modèle ne peut pas vérifier une identité, et changer la forme d’une demande suffit souvent à
                contourner une consigne. Un vrai secret ne doit jamais être dans le prompt : il reste côté serveur, derrière un vrai contrôle d’accès.</p>
            </section>}
          </aside>
        </div>
      )}
    </main>
  );
}
