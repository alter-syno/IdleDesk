type Listener = (waking: boolean) => void;

const listeners = new Set<Listener>();
let activeSlowRequests = 0;

function notify(waking: boolean) {
  for (const listener of listeners) {
    listener(waking);
  }
}

export function subscribeColdStart(listener: Listener): () => void {
  listeners.add(listener);
  listener(activeSlowRequests > 0);
  return () => {
    listeners.delete(listener);
  };
}

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  let markedSlow = false;
  const timer = setTimeout(() => {
    markedSlow = true;
    activeSlowRequests += 1;
    notify(true);
  }, 3000);

  try {
    return await fetch(input, init);
  } finally {
    clearTimeout(timer);
    if (markedSlow) {
      activeSlowRequests = Math.max(0, activeSlowRequests - 1);
      if (activeSlowRequests === 0) {
        notify(false);
      }
    }
  }
}
