// Augment the window interface to include the gtag function for TypeScript
declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
  }
}

/**
 * Tracks a page view in Google Analytics 4.
 * This should be called on initial page load and on route changes.
 * @param path - The path of the page to track (e.g., '/admin').
 */
export const trackPageView = (path: string) => {
  if (typeof window.gtag === 'function') {
    window.gtag('config', 'G-JLMN204S0L', {
      page_path: path,
    });
  } else {
    // This might happen if the GA script fails to load or is blocked.
    console.warn('Google Analytics gtag function is not available.');
  }
};

/**
 * Tracks a custom event in Google Analytics 4.
 * @param action - The name of the event (e.g., 'share_results').
 * @param params - An object of key-value pairs to send with the event.
 */
export const trackEvent = (action: string, params?: Record<string, any>) => {
  if (typeof window.gtag === 'function') {
    window.gtag('event', action, params);
  } else {
    console.warn('Google Analytics gtag function is not available.');
  }
};
