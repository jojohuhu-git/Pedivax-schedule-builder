// The app shell — docs/data-design.md's App.jsx. Owns the ticked formulary
// (the only state this app has) and keeps it in the URL `?s=` and in
// localStorage, so a clinic can bookmark or share its own formulary
// (docs/decisions.md, "State", same pattern as vaxapp). No date of birth and
// no patient information is ever entered or stored.
import { useEffect, useRef, useState } from 'react';
import { PRODUCTS } from '../data/products.js';
import { SERIES } from '../data/series.js';
import { SEASONAL } from '../data/seasonal.js';
import { SOURCES } from '../data/sources.js';
import { buildPlan } from '../logic/plan.js';
import { scorePlan } from '../logic/score.js';
import Formulary from './Formulary.jsx';
import Plan from './Plan.jsx';
import Rulebook from './Rulebook.jsx';
import './theme.css';
import './print.css';

const TICK_DELTA_MS = 4000;

function injectionsFor(ticked) {
  return scorePlan(buildPlan(ticked)).injections;
}

const STORAGE_KEY = 'pedivax-formulary';
const VALID_NAMES = new Set(PRODUCTS.filter((p) => !p.retired).map((p) => p.name));

function encodeFormulary(ticked) {
  return [...ticked].map(encodeURIComponent).join(',');
}

function decodeFormularyParam(raw) {
  if (!raw) return null;
  const names = raw.split(',').map(decodeURIComponent).filter((n) => VALID_NAMES.has(n));
  return new Set(names);
}

function readStoredFormulary() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!Array.isArray(raw)) return null;
    return new Set(raw.filter((n) => VALID_NAMES.has(n)));
  } catch {
    // localStorage unavailable or corrupt — fall through to an empty formulary rather than guessing.
    return null;
  }
}

function initialFormulary() {
  const fromUrl = decodeFormularyParam(new URLSearchParams(window.location.search).get('s'));
  if (fromUrl !== null) return fromUrl;
  return readStoredFormulary() ?? new Set();
}

// Measles is the one series with advice that depends on where a child lives or
// is travelling, which this app never asks. The words come from series.js (the
// facts marked `offPlan`), so this and the rulebook print the same sentences.
const MEASLES_OFF_PLAN = SERIES.MMR.facts.filter((f) => f.offPlan);

function SourceLink({ id }) {
  return (
    <a href={SOURCES[id].url} target="_blank" rel="noreferrer">
      {SOURCES[id].label}
    </a>
  );
}

// One notice above the plan: a headline that opens and closes the short lines
// under it. Both start closed so the schedule stays near the top. The words
// come from src/data, and the rulebook prints the same lines with their quotes.
function Notice({ id, title, about, facts }) {
  const [open, setOpen] = useState(false);
  const sources = [...new Set(facts.map((f) => f.source))];
  return (
    <div className="note">
      <button
        type="button"
        className="note-head"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        <span>
          <b>{title}</b> {about}
        </span>
        <span className="note-action">{open ? 'Hide' : 'Show'}</span>
      </button>
      <div id={id} hidden={!open}>
        {open && (
          <>
            {facts.map((f) => (
              <section className="note-topic" key={f.offPlan}>
                <h3>{f.offPlan}</h3>
                <ul>
                  {f.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </section>
            ))}
            <p className="note-src">
              {sources.length > 1 ? 'Sources: ' : 'Source: '}
              {sources.map((key, i) => (
                <span key={key}>
                  {i > 0 && ' · '}
                  <SourceLink id={key} />
                </span>
              ))}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [ticked, setTicked] = useState(initialFormulary);
  const [view, setView] = useState('plan');
  // F6: Reset used to wipe the formulary with no way back. `lastCleared`
  // holds what Reset just cleared so Formulary can offer Undo in its place;
  // any tick afterwards means the clinician has moved on, so it's dropped.
  const [lastCleared, setLastCleared] = useState(null);
  // F4: ticking a box silently re-rendered a long page with no sign of what
  // just changed — on a phone the injection count is off-screen entirely.
  // `tickDelta` is the before/after injection count for the tick that just
  // happened, shown next to the checklist itself (where the clinician is
  // already looking) and cleared a few seconds later.
  const [tickDelta, setTickDelta] = useState(null);
  const tickDeltaTimeout = useRef(null);

  useEffect(() => () => clearTimeout(tickDeltaTimeout.current), []);

  const showTickDelta = (before, after) => {
    clearTimeout(tickDeltaTimeout.current);
    if (before === after) {
      setTickDelta(null);
      return;
    }
    setTickDelta({ from: before, to: after });
    tickDeltaTimeout.current = setTimeout(() => setTickDelta(null), TICK_DELTA_MS);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (ticked.size) params.set('s', encodeFormulary(ticked));
    else params.delete('s');
    const query = params.toString();
    window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...ticked]));
    } catch {
      // Private browsing or storage disabled — the URL still carries state for this session.
    }
  }, [ticked]);

  const toggle = (name) => {
    setLastCleared(null);
    const next = new Set(ticked);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    showTickDelta(injectionsFor(ticked), injectionsFor(next));
    setTicked(next);
  };

  const add = (name) => {
    setLastCleared(null);
    if (ticked.has(name)) return;
    const next = new Set(ticked).add(name);
    showTickDelta(injectionsFor(ticked), injectionsFor(next));
    setTicked(next);
  };

  const reset = () => {
    if (ticked.size === 0) return;
    setLastCleared(ticked);
    setTickDelta(null);
    clearTimeout(tickDeltaTimeout.current);
    setTicked(new Set());
  };

  const undoReset = () => {
    if (!lastCleared) return;
    setTickDelta(null);
    clearTimeout(tickDeltaTimeout.current);
    setTicked(lastCleared);
    setLastCleared(null);
  };

  // F1: a one-tap starting formulary, then edited by hand from there.
  const applyPreset = (names) => {
    setLastCleared(null);
    const next = new Set(names);
    showTickDelta(injectionsFor(ticked), injectionsFor(next));
    setTicked(next);
  };

  return (
    <>
      <header>
        <div className="h-top">
          <div>
            <div className="eyebrow">Healthy child, birth to 18 years · no prior vaccines</div>
            <h1>Pedivax Schedule Builder</h1>
            <p className="sub">
              {view === 'plan'
                ? 'Tick the vaccine products your clinic stocks. The plan below shows every visit from birth to 18 years and which antigen each shot covers.'
                : "Every schedule rule and every product rule the plan uses, with its source and the sentence it was read from."}
            </p>
          </div>
          <div className="btns">
            <nav className="viewnav">
              <button
                type="button"
                className={view === 'plan' ? 'active' : ''}
                onClick={() => setView('plan')}
              >
                Plan
              </button>
              <button
                type="button"
                className={view === 'rulebook' ? 'active' : ''}
                onClick={() => setView('rulebook')}
              >
                Rulebook
              </button>
            </nav>
            <button id="print" type="button" onClick={() => window.print()}>
              Print / save PDF
            </button>
          </div>
        </div>
        {view === 'plan' && (
          <div className="banner">
            <Notice
              id="seasonal-doses"
              title="Flu, RSV and COVID-19"
              about="are not in this plan"
              facts={SEASONAL}
            />
            <Notice
              id="measles-timing"
              title="Measles"
              about="doses may be needed earlier for travel or an outbreak"
              facts={MEASLES_OFF_PLAN}
            />
          </div>
        )}
      </header>

      {view === 'plan' ? (
        <div className="wrap">
          <Formulary
            ticked={ticked}
            onToggle={toggle}
            onReset={reset}
            justCleared={lastCleared !== null}
            onUndoReset={undoReset}
            tickDelta={tickDelta}
            onApplyPreset={applyPreset}
          />
          <Plan ticked={ticked} onAddProduct={add} />
        </div>
      ) : (
        <Rulebook />
      )}

      <footer>Pedivax Schedule Builder · healthy child, no prior doses, no risk factors.</footer>
    </>
  );
}
