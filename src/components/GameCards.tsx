import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { playPlace } from '../audio/sfx';
import type { BlitzChoiceCard, BlitzPadCard, Card, ForgeCard, SlicerCard } from '../curriculum/types';
import { shuffledTiles } from '../engine/gameUtils';
import { Diagram } from './Diagrams';
import { PromptMath, Tex } from './Math';

export interface GameViewProps {
  card: Card;
  disabled: boolean;
  onAnswer: (correct: boolean) => void;
}

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA' || el?.isContentEditable === true;
}

/** Number keys 1–4 (or A–D) pick an answer tile or bucket. */
function useNumberKeys(count: number, onPick: (index: number) => void, enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (isTypingTarget(event.target)) return;
      const digit = /^[1-9]$/.test(event.key) ? Number(event.key) - 1 : -1;
      const letter = /^[a-dA-D]$/.test(event.key) ? event.key.toLowerCase().charCodeAt(0) - 97 : -1;
      const index = digit !== -1 ? digit : letter;
      if (index < 0 || index >= count) return;
      event.preventDefault();
      onPick(index);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count, onPick, enabled]);
}

function BlitzPadView({ card, disabled, onAnswer }: GameViewProps & { card: BlitzPadCard }) {
  const [value, setValue] = useState('');
  const submittedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = () => {
    if (disabled || submittedRef.current) return;
    const trimmed = value.trim();
    if (trimmed === '' || trimmed === '-' || trimmed === '.') return;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return;
    const tolerance = card.tolerance ?? 0;
    const ok = card.acceptNumbers.some((a) => Math.abs(parsed - a) <= tolerance + 1e-9);
    submittedRef.current = true;
    onAnswer(ok);
  };

  const press = (key: string) => {
    if (disabled) return;
    if (key !== 'C' && key !== 'BS') playPlace();
    setValue((v) => {
      if (key === 'C') return '';
      if (key === 'BS') return v.slice(0, -1);
      if (key === '.') {
        if (v.includes('.')) return v;
        return v === '' ? '0.' : `${v}.`;
      }
      if (key === '-') return v.startsWith('-') ? v.slice(1) : `-${v}`;
      if (v === '0') return key;
      return v.length < 10 ? v + key : v;
    });
  };

  // Physical keyboard: 0–9, '.', '-', Backspace, Delete/Clear, Enter/Space = stamp, Esc = blur.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
      const rating = document.activeElement === inputRef.current;
      if (event.key === 'Escape') {
        inputRef.current?.blur();
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (event.key === ' ' && (tag === 'BUTTON' || rating)) return;
        event.preventDefault();
        submit();
        return;
      }
      if (isTypingTarget(event.target)) return;
      if (/^[0-9]$/.test(event.key) || event.key === '.' || event.key === '-') {
        event.preventDefault();
        press(event.key);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        press('BS');
      } else if (event.key === 'Delete') {
        event.preventDefault();
        press('C');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <>
      <div className="prompt-block">
        <PromptMath latex={card.promptLatex} className="prompt-math prompt-math--blitz" />
      </div>
      <div className="answer-zone pad-zone">
        <div className="pad-readout-row">
          <input
            ref={inputRef}
            data-testid="answer-input"
            className="pad-readout"
            value={value}
            onChange={(e) => {
              if (disabled) return;
              setValue(e.target.value.replace(/[^0-9.\-]/g, '').slice(0, 10));
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submit();
              }
            }}
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            aria-label="Type your answer"
            placeholder="?"
            disabled={disabled}
          />
          {card.unit ? <span className="pad-unit">{card.unit}</span> : null}
        </div>
        <div className="keypad" role="group" aria-label="Number pad">
          {['1', '2', '3', 'BS', '4', '5', '6', '.', '7', '8', '9', '0'].map((key) => (
            <button
              key={key}
              type="button"
              className="key-btn"
              onClick={() => press(key)}
              disabled={disabled}
              aria-label={key === 'BS' ? 'Backspace' : key}
            >
              {key === 'BS' ? '⌫' : key}
            </button>
          ))}
          <button
            type="button"
            className="key-btn key-btn--clear"
            onClick={() => press('C')}
            disabled={disabled}
          >
            CLEAR
          </button>
        </div>
        <button
          type="button"
          className="paper-btn paper-btn--orange stamp-answer-btn"
          data-testid="pad-stamp"
          onClick={submit}
          disabled={disabled || value.trim() === ''}
        >
          STAMP ANSWER
        </button>
      </div>
    </>
  );
}

function BlitzChoiceView({ card, disabled, onAnswer }: GameViewProps & { card: BlitzChoiceCard }) {
  const [picked, setPicked] = useState<number | null>(null);

  const choose = (index: number) => {
    if (disabled || picked !== null) return;
    setPicked(index);
    onAnswer(index === card.answerIndex);
  };

  useNumberKeys(card.choices.length, choose, !disabled && picked === null);

  return (
    <>
      <div className="prompt-block">
        <PromptMath latex={card.promptLatex} className="prompt-math prompt-math--blitz" />
      </div>
      <div className="answer-zone choice-zone" data-testid="choice-grid">
        {card.choices.map((ch, i) => (
          <button
            key={i}
            type="button"
            className={`choice-tile${picked === i ? ' is-picked' : ''}`}
            data-testid={`choice-${i}`}
            disabled={disabled || picked !== null}
            onClick={() => choose(i)}
          >
            <span className="choice-letter" aria-hidden="true">
              {'ABCDEF'[i] ?? '?'}
            </span>
            <Tex latex={ch} className="choice-math" />
          </button>
        ))}
      </div>
    </>
  );
}

function ForgeView({ card, disabled, onAnswer }: GameViewProps & { card: ForgeCard }) {
  const tiles = useMemo(() => shuffledTiles(card), [card]);
  const [filled, setFilled] = useState<Array<string | null>>(() => card.slots.map(() => null));
  const [active, setActive] = useState(0);
  const [outcome, setOutcome] = useState<boolean | null>(null);
  const slotCount = card.slots.length;

  const place = (tile: string) => {
    if (disabled || outcome !== null || filled.includes(tile)) return;
    playPlace();
    let target = active;
    if (filled[target] !== null) {
      const empty = filled.findIndex((v) => v === null);
      if (empty !== -1) target = empty;
    }
    const next = [...filled];
    next[target] = tile;
    setFilled(next);
    const nextEmpty = next.findIndex((v) => v === null);
    if (nextEmpty !== -1) setActive(nextEmpty);
    if (next.every((v) => v !== null)) {
      const ok = next.every((v, i) => v === card.slots[i]);
      setOutcome(ok);
      onAnswer(ok);
    }
  };

  const clickSlot = (index: number) => {
    if (disabled || outcome !== null) return;
    setActive(index);
    if (filled[index] !== null) {
      const next = [...filled];
      next[index] = null;
      setFilled(next);
    }
  };

  useNumberKeys(
    tiles.length,
    (index) => {
      const tile = tiles[index];
      if (tile !== undefined) place(tile);
    },
    !disabled && outcome === null,
  );

  const wrong = outcome === false;

  return (
    <>
      <div className="prompt-block prompt-block--forge">
        <div className="forge-hint">SNAP THE MISSING PAPER TILE{filled.some((v) => v === null) ? '' : 'S'}</div>
        <div className="forge-formula" data-testid="forge-formula">
          {card.segments.map((segment, i) => (
            <Fragment key={i}>
              {segment ? <Tex latex={segment} className="forge-seg" /> : null}
              {i < slotCount ? (
                <button
                  type="button"
                  className={[
                    'forge-slot',
                    active === i && outcome === null ? 'is-active' : '',
                    filled[i] !== null ? 'is-filled' : '',
                    wrong ? 'is-wrong' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  data-testid={`forge-slot-${i}`}
                  data-filled={filled[i] ?? ''}
                  onClick={() => clickSlot(i)}
                  disabled={disabled || outcome !== null}
                  aria-label={filled[i] ? `Slot ${i + 1} holds ${filled[i]}` : `Blank slot ${i + 1}`}
                >
                  {filled[i] ? <Tex latex={filled[i] as string} /> : <span className="slot-q">?</span>}
                </button>
              ) : null}
            </Fragment>
          ))}
        </div>
      </div>
      <div className="answer-zone forge-zone">
        <div className="forge-tiles" data-testid="forge-tiles" role="group" aria-label="Cut-out formula tiles">
          {tiles.map((tile, i) => (
            <button
              key={`${tile}-${i}`}
              type="button"
              className={`forge-tile${filled.includes(tile) ? ' is-used' : ''}`}
              data-testid={`forge-tile-${i}`}
              data-tile-index={i}
              data-latex={tile}
              disabled={disabled || outcome !== null || filled.includes(tile)}
              onClick={() => place(tile)}
            >
              <Tex latex={tile} className="forge-tile-math" />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function SlicerView({ card, disabled, onAnswer }: GameViewProps & { card: SlicerCard }) {
  const [picked, setPicked] = useState<number | null>(null);
  const labels = card.bucketsLatex ?? card.buckets;
  const isLatex = Boolean(card.bucketsLatex);
  const count = labels.length;

  const pick = (index: number) => {
    if (disabled || picked !== null) return;
    setPicked(index);
    onAnswer(index === card.answerIndex);
  };

  useNumberKeys(count, pick, !disabled && picked === null);

  return (
    <>
      <div className="prompt-block prompt-block--slicer">
        {card.promptText ? <p className="slicer-prompt-text">{card.promptText}</p> : null}
        {card.promptLatex ? <PromptMath latex={card.promptLatex} className="slicer-prompt-math" /> : null}
      </div>
      {card.diagram ? (
        <div className="diagram-frame" data-testid="diagram-frame">
          <Diagram spec={card.diagram} />
        </div>
      ) : null}
      <div className={`answer-zone bucket-grid bucket-grid--${Math.min(count, 4)}`}>
        {labels.map((label, i) => (
          <button
            key={`${label}-${i}`}
            type="button"
            className={`bucket-btn${isLatex ? ' bucket-btn--math' : ''}${picked === i ? ' is-picked' : ''}`}
            data-testid={`bucket-${i}`}
            data-bucket-index={i}
            disabled={disabled || picked !== null}
            onClick={() => pick(i)}
          >
            {isLatex ? <Tex latex={label} className="bucket-math" /> : <span>{label}</span>}
          </button>
        ))}
      </div>
    </>
  );
}

export function GameView(props: GameViewProps) {
  const { card } = props;
  if (card.game === 'blitz') {
    return card.mode === 'pad' ? <BlitzPadView {...props} card={card} /> : <BlitzChoiceView {...props} card={card} />;
  }
  if (card.game === 'forge') return <ForgeView {...props} card={card} />;
  return <SlicerView {...props} card={card} />;
}
