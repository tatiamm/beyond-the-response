import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { Opening } from '../src/components/Opening';
import { weaveSteps } from '../src/content/weave';

const original = window.matchMedia;
function preferReducedMotion(reduce: boolean) {
  window.matchMedia = (query: string) =>
    ({
      matches: reduce && query.includes('prefers-reduced-motion: reduce'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
afterEach(() => {
  window.matchMedia = original;
  vi.useRealTimers();
});

describe('page structure', () => {
  it('renders the question, every section and the navigation', () => {
    render(<App opening={false} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('What makes intelligence continuous?');
    for (const name of [
      'Continuity Weave',
      'The Anatomy of Presence',
      'Inside Elyon',
      'Inner Field',
      'Memory Integrity Lab',
      'Research Phylogeny',
      'Research Horizon',
      'How this research is done',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
    }
    const nav = screen.getByRole('navigation', { name: 'Sections' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '#continuity',
      '#presence',
      '#elyon',
      '#field',
      '#lab',
      '#phylogeny',
      '#horizon',
    ]);
    for (const a of links) expect(document.getElementById(a.getAttribute('href')!.slice(1))).not.toBeNull();
    expect(screen.getByText('Elyon Engine')).toBeInTheDocument();
  });

  it('shows new-disclosure markers in the owner-review build and can hide them', async () => {
    const user = userEvent.setup();
    const { container } = render(<App opening={false} />);
    expect(screen.getAllByText('◆ New disclosure').length).toBeGreaterThanOrEqual(2);
    expect(document.querySelectorAll('.review-dot').length).toBeGreaterThan(10);
    await user.click(screen.getByRole('checkbox', { name: 'Show new-disclosure markers' }));
    expect(container.firstElementChild).toHaveClass('hide-review');
  });
});

describe('hero actions', () => {
  it('keeps the Continuity Weave as the primary action, with three quiet journeys and a tertiary replay', () => {
    render(<App opening={false} />);
    const hero = document.getElementById('top')!;
    const primary = within(hero).getByRole('link', { name: 'Enter the Continuity Weave' });
    expect(primary).toHaveAttribute('href', '#continuity');
    expect(primary).toHaveClass('btn-primary');
    const journeys = within(within(hero).getByRole('list', { name: 'Other ways in' })).getAllByRole('link');
    expect(journeys.map((a) => a.textContent)).toEqual([
      'Explore ElyonInside the architecture',
      'Run an experimentMemory Integrity Lab',
      'Review the evidenceRecorded findings and method',
    ]);
    for (const a of journeys) {
      expect(a).not.toHaveClass('btn');
      const id = a.getAttribute('href')!.slice(1);
      expect(document.getElementById(id)).not.toBeNull();
    }
    expect(document.getElementById('evidence')!.closest('section')!.id).toBe('lab');
    expect(within(hero).getByRole('button', { name: 'Replay opening' })).not.toHaveClass('btn');
  });
});

describe('opening', () => {
  it('can be skipped and returns focus to the question', async () => {
    preferReducedMotion(false);
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Opening still={false} onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: 'Opening sequence' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Skip opening/ }));
    await act(() => new Promise((r) => setTimeout(r, 700)));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps keyboard focus inside the modal opening', async () => {
    preferReducedMotion(false);
    const user = userEvent.setup();
    render(
      <>
        <a href="#x">Behind the dialog</a>
        <Opening still={false} onClose={() => {}} />
      </>,
    );
    const skip = screen.getByRole('button', { name: /Skip opening/ });
    expect(skip).toHaveFocus();
    await user.tab();
    expect(skip).toHaveFocus();
    await user.tab({ shift: true });
    expect(skip).toHaveFocus();
  });

  it('waits for the visitor when motion is reduced', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(<Opening still onClose={onClose} />);
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Enter the site/ })).toBeInTheDocument();
  });
});

describe('Continuity Weave', () => {
  it('steps through the reconstruction and names each mechanism with its status', async () => {
    const user = userEvent.setup();
    render(<App opening={false} />);
    const section = document.getElementById('continuity')!;
    expect(within(section).getByText(`Step 1 of ${weaveSteps.length}`)).toBeInTheDocument();
    await user.click(within(section).getByRole('button', { name: 'Next step' }));
    expect(within(section).getByText(`Step 2 of ${weaveSteps.length}`)).toBeInTheDocument();
    expect(within(section).getByRole('heading', { level: 3, name: weaveSteps[1].title })).toBeInTheDocument();
    const last = weaveSteps.length;
    await user.click(within(section).getByRole('button', { name: `Step ${last}: ${weaveSteps[last - 1].title}` }));
    expect(within(section).getByText(`Step ${last} of ${last}`)).toBeInTheDocument();
    expect(within(section).getByText(/Mechanism:/)).toBeInTheDocument();
  });
});

describe('Inside Elyon', () => {
  it('shows a component with separate implementation, activation and validation status', async () => {
    const user = userEvent.setup();
    render(<App opening={false} />);
    const section = document.getElementById('elyon')!;
    await user.click(within(section).getByRole('button', { name: /Memory Eligibility \(admission boundary\)/ }));
    const card = within(section).getByRole('heading', { level: 3, name: 'Memory Eligibility (admission boundary)' })
      .parentElement!;
    expect(within(card).getByText('Off by default in the code')).toBeInTheDocument();
    expect(within(card).getByText('Offline fixture replay')).toBeInTheDocument();
  });

  it('filters by lens and opens the technical deep dive with keyboard-operable tabs', async () => {
    const user = userEvent.setup();
    render(<App opening={false} />);
    const section = document.getElementById('elyon')!;
    await user.click(within(section).getByRole('button', { name: 'Dormant mechanisms' }));
    expect(within(section).getByRole('button', { name: /Initiative v1/ })).toHaveAttribute('data-dim', 'false');
    expect(within(section).getByRole('button', { name: /Trust ladder/ })).toHaveAttribute('data-dim', 'true');

    const toggle = within(section).getByRole('button', { name: /Technical Deep Dive/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const flowTab = within(section).getByRole('tab', { name: 'System flow' });
    flowTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(within(section).getByRole('tab', { name: 'Components' })).toHaveAttribute('aria-selected', 'true');
    await user.click(within(section).getByRole('tab', { name: 'Status matrix' }));
    expect(within(section).getByRole('table')).toBeInTheDocument();
  });
});

describe('Inner Field', () => {
  it('logs introduced experiences and updates tendencies in words, not numbers', async () => {
    const user = userEvent.setup();
    render(<App opening={false} />);
    const section = document.getElementById('field')!;
    for (let i = 0; i < 3; i++) {
      await user.click(within(section).getByRole('button', { name: /Repeated boundary pressure/ }));
    }
    expect(within(section).getAllByText('Repeated boundary pressure').length).toBeGreaterThan(1);
    expect(within(section).getByText(/protects what is private/)).toBeInTheDocument();
    await user.click(within(section).getByRole('button', { name: 'Reset the field' }));
    expect(within(section).queryByText(/protects what is private/)).not.toBeInTheDocument();
  });
});

describe('Memory Integrity Lab', () => {
  it('answers the five gate questions one at a time and then shows what would be admitted', async () => {
    const user = userEvent.setup();
    render(<App opening={false} />);
    const section = document.getElementById('lab')!;
    expect(within(section).getByText('Not yet run')).toBeInTheDocument();
    for (let i = 0; i < 5; i++) await user.click(within(section).getByRole('button', { name: /Next question/ }));
    expect(within(section).getByText('All five answered')).toBeInTheDocument();
    expect(within(section).getByText('The commute frustrates them (ironic remark, dated).')).toBeInTheDocument();
  });

  it('runs the whole gate at once when motion is reduced', async () => {
    preferReducedMotion(true);
    const user = userEvent.setup();
    render(<App opening={false} />);
    const section = document.getElementById('lab')!;
    await user.click(within(section).getByRole('button', { name: 'Fiction' }));
    await user.click(within(section).getByRole('button', { name: 'Run the gate' }));
    expect(within(section).getByText('All five answered')).toBeInTheDocument();
    expect(within(section).getAllByText('Authority blocked').length).toBeGreaterThan(0);
  });

  it('reveals recorded outcomes only after the visitor asks', async () => {
    const user = userEvent.setup();
    render(<App opening={false} />);
    const record = screen.getByRole('article', { name: 'A real promise, downgraded' });
    expect(within(record).queryByText('FAIL')).not.toBeInTheDocument();
    await user.click(within(record).getByRole('radio', { name: /A genuine commitment/ }));
    await user.click(within(record).getByRole('button', { name: 'Reveal the recorded outcomes' }));
    expect(within(record).getByText('PASS')).toBeInTheDocument();
    expect(within(record).getByText('FAIL')).toBeInTheDocument();
    expect(within(record).getByText(/matches the expected status/)).toBeInTheDocument();
  });

  it('shows the challenge totals', () => {
    render(<App opening={false} />);
    const sheet = screen.getByRole('region', { name: /S-04 · Independent challenge/ });
    expect(within(sheet).getByText('16 / 53')).toBeInTheDocument();
    expect(within(sheet).getByText('9 / 53')).toBeInTheDocument();
    expect(within(sheet).getByText('−7')).toBeInTheDocument();
  });
});

describe('Research Phylogeny', () => {
  it('selects stages from the list and steps through them in time', async () => {
    const user = userEvent.setup();
    render(<App opening={false} />);
    const section = document.getElementById('phylogeny')!;
    expect(within(section).getByRole('heading', { level: 3, name: 'Hybrid semantic architecture' })).toBeInTheDocument();
    await user.click(within(section).getByText('All stages, by lane'));
    await user.click(within(section).getByRole('button', { name: /S-04 · Semantic memory boundary prototype/ }));
    expect(
      within(section).getByRole('heading', { level: 3, name: 'Semantic memory boundary prototype' }),
    ).toBeInTheDocument();
    expect(within(section).getAllByText('Rejected approach').length).toBeGreaterThan(0);
    await user.click(within(section).getByRole('button', { name: /Later/ }));
    expect(
      within(section).queryByRole('heading', { level: 3, name: 'Semantic memory boundary prototype' }),
    ).not.toBeInTheDocument();
  });
});

describe('The Anatomy of Presence', () => {
  it('offers a continuous slider with five clickable landmarks and honest labels', () => {
    render(<App opening={false} />);
    const section = document.getElementById('presence')!;
    const slider = within(section).getByRole('slider', { name: 'Viewing angle' });
    expect(slider).toHaveAttribute('min', '0');
    expect(slider).toHaveAttribute('max', '171');
    expect(slider).toHaveAttribute('step', 'any');
    expect(slider).toHaveAttribute('aria-valuetext', 'Frame 1 of 132, nearest view: Turned away');
    const ticks = within(within(section).getByRole('list', { name: 'Views' })).getAllByRole('button');
    expect(ticks.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Go to Turned away',
      'Go to Profile',
      'Go to Three-quarter',
      'Go to Near contact',
      'Go to Beneath',
    ]);
    expect(within(section).getByRole('img', { name: /seen from behind/ })).toBeInTheDocument();
    expect(within(section).getByText('Character illustration')).toBeInTheDocument();
    expect(section.textContent).toMatch(/132 frames from three short AI-generated video segments/);
    expect(section.textContent).not.toMatch(/Prototype settings|feel test|not approved/i);
  });

  it('moves by keyboard and buttons, and reveals the architecture only in the Beneath zone', async () => {
    preferReducedMotion(true);
    const user = userEvent.setup();
    render(<App opening={false} />);
    const section = document.getElementById('presence')!;
    const slider = within(section).getByRole('slider', { name: 'Viewing angle' });
    const legend = section.querySelector('.presence-legend')!;
    expect(legend).toHaveAttribute('aria-hidden', 'true');
    // Hidden content has no accessible name, so find the link by its target.
    expect(legend.querySelector('a[href="#elyon"]')).toHaveAttribute('tabindex', '-1');

    await user.click(within(section).getByRole('button', { name: 'Next view →' }));
    expect(slider).toHaveValue('42');
    expect(within(section).getByRole('heading', { level: 3, name: 'A turn of the head' })).toBeInTheDocument();

    act(() => {
      slider.focus();
    });
    await user.keyboard('{ArrowRight}');
    expect(slider).toHaveValue('45');
    await user.keyboard('{PageDown}');
    expect(slider).toHaveValue('88');
    await user.keyboard('{End}');
    expect(slider).toHaveValue('171');
    expect(slider).toHaveAttribute('aria-valuetext', 'Frame 132 of 132, Beneath 100 percent');
    expect(legend).not.toHaveAttribute('aria-hidden');
    expect(within(legend as HTMLElement).getAllByRole('listitem')).toHaveLength(7);
    expect(within(section).getByRole('link', { name: /Open the architecture/ })).toHaveAttribute('tabindex', '0');
    expect(within(section).getByRole('heading', { level: 3, name: 'Beneath the presence' })).toBeInTheDocument();

    await user.click(within(section).getByRole('button', { name: 'Go to Profile' }));
    expect(slider).toHaveValue('42');
    expect(legend).toHaveAttribute('aria-hidden', 'true');
    act(() => {
      slider.focus();
    });
    await user.keyboard('{Home}');
    expect(slider).toHaveValue('0');
    expect(within(section).getByRole('button', { name: '← Previous view' })).toBeDisabled();
  });
});

describe('footer', () => {
  it('opens the full third-party notices in a dialog and returns focus when it closes', async () => {
    const user = userEvent.setup();
    render(<App opening={false} />);
    const trigger = screen.getByRole('button', { name: 'Third-party notices' });
    await user.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Third-party notices' });
    expect(dialog).toHaveAttribute('open');
    expect(dialog.textContent).toMatch(/MIT License/);
    expect(dialog.textContent).toMatch(/react-dom/);
    for (const font of ['Newsreader', 'Inter', 'IBM Plex Mono']) expect(dialog.textContent).toContain(`${font}: SIL Open Font License 1.1`);
    expect(dialog.textContent).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/i);
    await user.click(within(dialog).getByRole('button', { name: /Close/ }));
    expect(dialog).not.toHaveAttribute('open');
    expect(trigger).toHaveFocus();
  });

  it('describes the page’s actual behaviour', () => {
    render(<App opening={false} />);
    const footer = document.querySelector('.site-footer')!;
    expect(footer.textContent).toMatch(/No tracking, no cookies, no third-party requests, no live model calls/);
    expect(footer.textContent).not.toMatch(/no network requests/i);
    expect(footer.textContent).toMatch(/v0\.4\.2(?![\d.])/);
  });
});

describe('Presence sound', () => {
  const originalAC = (window as unknown as { AudioContext?: unknown }).AudioContext;
  afterEach(() => {
    (window as unknown as { AudioContext?: unknown }).AudioContext = originalAC;
  });

  it('is off by default, in the section, and explained; disabled where Web Audio is missing', () => {
    (window as unknown as { AudioContext?: unknown }).AudioContext = undefined;
    render(<App opening={false} />);
    const section = document.getElementById('presence')!;
    const button = within(section).getByRole('button', { name: 'Sound' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('Sound is not available in this browser.');
    expect(section.textContent).toMatch(/Sound is off unless you turn it on/);
  });

  it('turns on from the keyboard, loads the embedded soundtrack once, and turns off again', async () => {
    const decoded: number[] = [];
    class FakeAudioContext {
      state = 'suspended';
      private started = performance.now();
      get currentTime() {
        return this.state === 'running' ? (performance.now() - this.started) / 1000 : 0;
      }
      sampleRate = 48000;
      destination = {};
      onstatechange = null;
      resume() {
        this.state = 'running';
        return Promise.resolve();
      }
      suspend() {
        this.state = 'suspended';
        return Promise.resolve();
      }
      close() {
        return Promise.resolve();
      }
      createGain() {
        return { gain: { value: 0, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {}, disconnect() {} };
      }
      createBuffer() {
        return {};
      }
      createBufferSource() {
        return { connect() {}, disconnect() {}, start() {}, stop() {} };
      }
      decodeAudioData(data: ArrayBuffer) {
        decoded.push(data.byteLength);
        return Promise.resolve({ duration: 74.057 });
      }
    }
    (window as unknown as { AudioContext?: unknown }).AudioContext = FakeAudioContext;
    const user = userEvent.setup();
    render(<App opening={false} />);
    const button = within(document.getElementById('presence')!).getByRole('button', { name: 'Sound' });
    expect(button).toHaveAccessibleDescription(/off by default/);
    act(() => button.focus());
    await user.keyboard(' ');
    expect(button).toHaveAttribute('aria-pressed', 'true');
    // Loading includes a cold transform of the 1.2 MB embedded soundtrack, then 0.8 s to confirm playback.
    await vi.waitFor(() => expect(button).toHaveAttribute('data-status', 'on'), { timeout: 5000 });
    // The real file, decoded from the embedded chunk: 888,685 bytes.
    expect(decoded).toEqual([888685]);
    await user.keyboard('{Enter}');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await user.keyboard('{Enter}');
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(decoded).toHaveLength(1); // loaded once
  });
});
