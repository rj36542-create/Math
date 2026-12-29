import { toggleMuted, useSoundMuted } from '../audio/sfx';

/** Persistent sound on/off switch for the top bar. Uses an inline SVG, no emoji. */
export function SoundToggle() {
  const muted = useSoundMuted();
  return (
    <button
      type="button"
      className="paper-btn ref-trigger sound-toggle"
      data-testid="mute-toggle"
      aria-pressed={muted}
      aria-label={muted ? 'Turn sounds on' : 'Mute sounds'}
      title={muted ? 'Sounds are off — tap to turn on' : 'Sounds are on — tap to mute'}
      onClick={() => toggleMuted()}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 9.5h4l5-4v13l-5-4H4z" fill="currentColor" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        {muted ? (
          <path d="M16.5 9l5 6M21.5 9l-5 6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        ) : (
          <>
            <path d="M16 8.6c1.5 1.8 1.5 5 0 6.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M19 6.2c2.7 3.1 2.7 8.5 0 11.6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
      </svg>
      <span className="sound-label">{muted ? 'MUTED' : 'SOUND'}</span>
    </button>
  );
}
