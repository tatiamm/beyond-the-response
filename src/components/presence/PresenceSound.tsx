import { useId } from 'react';
import type { AmbientStatus } from '../../lib/ambientLoop';

/** What the control shows: "On" only while the music is confirmed playing (or turned on out of view). */
const stateText: Record<AmbientStatus, string> = {
  off: 'Off',
  loading: '…',
  on: 'On',
  blocked: 'Off',
  error: 'Off',
  unsupported: 'Off',
};

/**
 * The discreet Sound control for The Anatomy of Presence: a toggle button (aria-pressed), in the
 * section's own flow so it never covers the portrait or the page. Keyboard: Tab, then Space or Enter.
 */
export function PresenceSound({
  status,
  failures,
  onToggle,
}: {
  status: AmbientStatus;
  failures: number;
  onToggle: () => void;
}) {
  const noteId = useId();
  const unsupported = status === 'unsupported';
  const pressed = status === 'on' || status === 'loading';
  const message =
    status === 'error'
      ? failures > 1
        ? 'The music could not be loaded. If it keeps failing, reload the page and try again.'
        : 'The music could not be loaded. Press Sound to try again.'
      : status === 'blocked'
        ? 'The browser paused the music. Press Sound to play it again.'
        : status === 'loading'
          ? 'Starting the music.'
          : '';
  return (
    <span className="presence-sound-wrap">
      <button
        type="button"
        className="presence-sound"
        aria-pressed={pressed}
        aria-describedby={noteId}
        data-status={status}
        disabled={unsupported}
        onClick={onToggle}
        title={unsupported ? 'Sound is not available in this browser.' : 'Optional ambient music for this section. Off by default.'}
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M2.5 6v4h2.6L9 12.8V3.2L5.1 6z" fill="currentColor" fillOpacity=".12" />
          <path className="ps-wave" d="M11 5.6a3.4 3.4 0 0 1 0 4.8M12.9 3.9a5.8 5.8 0 0 1 0 8.2" />
          <path className="ps-mute" d="M11.3 6.2l3 3.6M14.3 6.2l-3 3.6" />
        </svg>
        <span className="ps-label">Sound</span>
        <span className="ps-state" aria-hidden="true">
          {stateText[status]}
        </span>
      </button>
      <span id={noteId} className="visually-hidden">
        {unsupported
          ? 'Sound is not available in this browser.'
          : 'Optional ambient music for this section, off by default. It plays only while this section is on screen.'}
      </span>
      <span className="visually-hidden" role="status" aria-live="polite">
        {message}
      </span>
    </span>
  );
}
