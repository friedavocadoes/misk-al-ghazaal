/** Runs in the document head, before streamed page content can paint. */
export const INITIAL_LOADING_EXCLUDED = /^\/(?:en\/|ar\/)?(?:admin|auth|originales|orders|preferences)(?:\/|$)/;
export const INITIAL_LOADING_BOOT = `(()=>{if(!${INITIAL_LOADING_EXCLUDED}.test(location.pathname)){document.documentElement.dataset.loading='1';window.__initialLoadingTimeout=setTimeout(()=>{delete document.documentElement.dataset.loading;window.dispatchEvent(new Event('mag:intro-done'))},10000)}})()`;

export const INITIAL_LOADING_CSS = `#initial-loading-screen{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:var(--color-bg,#fbf7ef)}#initial-loading-screen svg{width:120px;height:auto}html:not([data-loading="1"]) #initial-loading-screen{display:none}`;
