import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearPendingConnect, hasPendingConnect, pendingConnectPath, savePendingConnect } from '../pendingConnect';

describe('pendingConnect', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.useRealTimers());

  it('round-trips the request into the connect path', () => {
    expect(pendingConnectPath()).toBeNull();
    savePendingConnect('a:b/c+d');
    expect(hasPendingConnect()).toBe(true);
    expect(pendingConnectPath()).toBe('/connect/authorize?request=a%3Ab%2Fc%2Bd');
    clearPendingConnect();
    expect(hasPendingConnect()).toBe(false);
  });

  it('expires with the backend request (15 minutes)', () => {
    vi.useFakeTimers();
    savePendingConnect('blob');
    vi.advanceTimersByTime(15 * 60 * 1000 + 1);
    expect(pendingConnectPath()).toBeNull();
  });

  it('ignores corrupt storage', () => {
    sessionStorage.setItem('trudev_pending_connect', '{not json');
    expect(hasPendingConnect()).toBe(false);
  });
});
