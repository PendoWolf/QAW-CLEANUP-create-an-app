import { useEffect, useState } from "react";
import { api, type AppState } from "./api";

// Seam for Pendo. Novus installs the Pendo agent, which provides window.pendo
// at runtime; this fires a Track Event for each action. No-op when the agent
// isn't present (local dev), so the app and Playwright mocks both stay simple.
function trackEvent(name: string) {
  if (typeof window !== "undefined") {
    window.pendo?.track?.(`demo-${name}`);
  }
}

// Outcome Track Events, keyed by action. These fire only after the server
// confirms the change, so they count successful updates, not button clicks.
const OUTCOME_EVENTS: Record<string, string> = {
  increment: "Counter incremented",
  decrement: "Counter decremented",
};

function trackOutcome(action: string, next: AppState) {
  const eventName = OUTCOME_EVENTS[action];
  if (!eventName || typeof window === "undefined") return;
  try {
    window.pendo?.track?.(eventName, {
      counter_value: next.counter,
      last_action: next.lastAction,
    });
  } catch {
    // Tracking must never break the counter flow.
  }
}

export default function App() {
  const [state, setState] = useState<AppState>({ counter: 0, lastAction: "none" });
  const [error, setError] = useState<string | null>(null);

  const run = async (name: string, fn: () => Promise<AppState>) => {
    try {
      setError(null);
      const next = await fn();
      setState(next);
      trackEvent(name);
      trackOutcome(name, next);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  useEffect(() => {
    run("load", api.getState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", maxWidth: 480, margin: "4rem auto", textAlign: "center" }}>
      <h1>QAWolf Demo</h1>

      <p data-testid="counter-value" style={{ fontSize: "3rem", margin: "1rem 0" }}>
        {state.counter}
      </p>
      <p data-testid="last-action" style={{ color: "#666" }}>
        Last action: {state.lastAction}
      </p>

      <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
        <button data-testid="btn-increment" onClick={() => run("increment", api.increment)}>
          Increment
        </button>
        <button data-testid="btn-decrement" onClick={() => run("decrement", api.decrement)}>
          Decrement
        </button>
        <button data-testid="btn-reset" onClick={() => run("reset", api.reset)}>
          Reset
        </button>
        <button data-testid="btn-refresh" onClick={() => run("refresh", api.getState)}>
          Refresh
        </button>
      </div>

      {error && (
        <p data-testid="error" style={{ color: "crimson", marginTop: 16 }}>
          {error}
        </p>
      )}
    </main>
  );
}
