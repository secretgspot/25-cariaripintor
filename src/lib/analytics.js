/**
 * Fire-and-forget GA4 events. The tag is installed inline in `app.html`, so
 * `window.gtag` is a plain function by the time a visitor can touch the page.
 * Everything here is a no-op during SSR.
 */
export function track(event, params = {}) {
	if (typeof window === 'undefined') return;
	window.gtag?.('event', event, params);
}
