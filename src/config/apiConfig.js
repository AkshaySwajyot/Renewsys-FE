import axios from 'axios';

const normalizeOrigin = (val) =>
  (val || '').trim().replace(/\/+$/, '').replace(/\/api$/, '');

const pickConfiguredOrigin = () => {
  const candidates = [
    normalizeOrigin(import.meta.env.VITE_API_BASE_URL),
    normalizeOrigin(import.meta.env.VITE_API_URL),
  ].filter(Boolean);

  if (import.meta.env.PROD) {
    // Never let a stray localhost/.env value override production builds
    const nonLocal = candidates.find(
      (u) => !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(u)
    );
    return nonLocal || 'https://renewsyswebbe.hub.swajyot.co.in:8097';
  }
  return candidates[0] || 'http://localhost:8086';
};

export const API_ORIGIN = pickConfiguredOrigin();

export const API_BASE_URL = `${API_ORIGIN}/api`;
export const WS_URL = `${API_ORIGIN}/ws`;
// Use xhr-polling so SockJS works cleanly behind Nginx proxies without WebSocket 400 handshake noise
export const SOCKJS_OPTIONS = { transports: ['xhr-polling'] };

export function rewriteApiUrl(url) {
  if (typeof url !== 'string') return url;
  if (url.startsWith('http://localhost:8086')) {
    return `${API_ORIGIN}${url.slice('http://localhost:8086'.length)}`;
  }
  if (url.startsWith('ws://localhost:8086')) {
    const wsOrigin = API_ORIGIN.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:');
    return `${wsOrigin}${url.slice('ws://localhost:8086'.length)}`;
  }
  return url;
}

let rewriteInstalled = false;

export function installGlobalApiRewrite() {
  if (rewriteInstalled) return;
  rewriteInstalled = true;

  axios.interceptors.request.use((config) => {
    if (config.url) {
      config.url = rewriteApiUrl(config.url);
    }
    if (config.baseURL) {
      config.baseURL = rewriteApiUrl(config.baseURL);
    }
    return config;
  });

  if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      if (typeof input === 'string') {
        return originalFetch(rewriteApiUrl(input), init);
      }
      if (input instanceof Request) {
        const rewritten = rewriteApiUrl(input.url);
        if (rewritten !== input.url) {
          return originalFetch(new Request(rewritten, input), init);
        }
      }
      return originalFetch(input, init);
    };
  }
}
