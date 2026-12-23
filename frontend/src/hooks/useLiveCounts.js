/**
 * Keeps the learner's unread-message and incoming-request counts fresh by asking
 * GET /api/dashboard every 15 seconds (polling, like the chat). When a count goes
 * up, a notification is shown so the app feels "live" without WebSockets.
 */
import { useEffect, useRef, useState } from 'react';
import { partnerApi } from '../api/services';

export const LIVE_POLL_INTERVAL_MS = 15000;

export default function useLiveCounts(enabled, { onNewMessages, onNewRequests } = {}) {
  const [counts, setCounts] = useState({ unreadMessages: 0, pendingReceived: 0 });
  const previous = useRef(null);
  const callbacks = useRef({ onNewMessages, onNewRequests });
  callbacks.current = { onNewMessages, onNewRequests };

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    const refresh = async () => {
      if (document.hidden) return; // do not poll from a background tab
      try {
        const { stats } = await partnerApi.dashboard();
        if (cancelled) return;
        const next = { unreadMessages: stats.unreadMessages, pendingReceived: stats.pendingReceived };
        if (previous.current) {
          if (next.unreadMessages > previous.current.unreadMessages) callbacks.current.onNewMessages?.(next.unreadMessages);
          if (next.pendingReceived > previous.current.pendingReceived) callbacks.current.onNewRequests?.(next.pendingReceived);
        }
        previous.current = next;
        setCounts(next);
      } catch {
        // A failed refresh is not shown: the next poll tries again.
      }
    };
    refresh();
    const timer = setInterval(refresh, LIVE_POLL_INTERVAL_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [enabled]);

  return counts;
}
