// The app shell — docs/data-design.md's App.jsx. Owns the ticked formulary
// (the only state this app has) and keeps it in the URL `?s=` and in
// localStorage, so a clinic can bookmark or share its own formulary
// (docs/decisions.md, "State", same pattern as vaxapp). No date of birth and
// no patient information is ever entered or stored.
import { useEffect, useRef, useState } from 'react';
import { PRODUCTS } from '../data/products.js';
import { SERIES } from '../data/series.js';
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

// The headline names both situations so it is useful on its own: on a phone the
// details start closed (theme.css, 860px), because the open list is 529px tall
// and the schedule has to stay near the top there (decision 2026-09-26). Same
// pattern as Formulary's checklist; on a wider screen the list always shows.
function MeaslesNote() {
  const [open, setOpen] = useState(false);
  return (
    <div className="note" role="note" aria-label="Measles travel and outbreak timing">
      <b>Measles doses may be needed earlier for international travel or a Washington outbreak.</b>{' '}
      The plan below stays on the routine ages.{' '}
      <button
        type="button"
        className="note-toggle"
        aria-expanded={open}
        aria-controls="measles-timing"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Hide timing' : 'Show timing'}
      </button>
      <ul className={`note-list${open ? ' open' : ''}`} id="measles-timing">
        {MEASLES_OFF_PLAN.map((f) => (
          <li key={f.offPlan}>
            <b>{f.offPlan}:</b> <span>{f.claim}</span>
            <span className="note-src">
              <SourceLink id={f.source} />
              {' · '}
              <span className="note-date">checked {f.verified}</span>
              {f.currentStatus && (
                <>
                  {' · '}
                  <SourceLink id={f.currentStatus} />
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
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
            <div className="note">
              <b>Not included in this plan:</b> influenza (every year from 6 months) and COVID-19 (per current
              season) follow their own annual cadence, not fixed well-child ages. RSV antibody is seasonal and is
              not a vaccine series. Give these alongside the plan below.
            </div>
            <MeaslesNote />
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
