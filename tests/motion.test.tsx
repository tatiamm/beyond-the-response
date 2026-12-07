import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Reveal } from '../src/components/Marks';

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;

const original = globalThis.IntersectionObserver;
afterEach(() => {
  globalThis.IntersectionObserver = original;
});

describe('reveal on scroll', () => {
  it('uses the latest of several queued entries (stale "hidden", then "visible")', () => {
    let deliver: Callback = () => {};
    globalThis.IntersectionObserver = class {
      constructor(cb: Callback) {
        deliver = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    } as unknown as typeof IntersectionObserver;

    const { container } = render(
      <Reveal>
        <p>Scale band</p>
      </Reveal>,
    );
    const el = container.querySelector('.reveal')!;
    expect(el).not.toHaveClass('is-in');
    // A busy page after a deep-link scroll: both entries arrive in one callback.
    act(() => deliver([{ isIntersecting: false }, { isIntersecting: true }]));
    expect(el).toHaveClass('is-in');
  });
});
