const MIN_SITE_SCALE = 0.5;
const MAX_SITE_SCALE = 1.5;

export function getSiteScale(currentPixelRatio, initialPixelRatio) {
    if (!Number.isFinite(currentPixelRatio) || currentPixelRatio <= 0 ||
        !Number.isFinite(initialPixelRatio) || initialPixelRatio <= 0) {
        return 1;
    }

    return Math.max(MIN_SITE_SCALE, Math.min(MAX_SITE_SCALE, currentPixelRatio / initialPixelRatio));
}

export function initSiteScale(screenElement, browserWindow = window) {
    const initialPixelRatio = browserWindow.devicePixelRatio || 1;
    const updateSiteScale = () => {
        const currentPixelRatio = browserWindow.devicePixelRatio || initialPixelRatio;
        screenElement.style.setProperty('--site-zoom', getSiteScale(currentPixelRatio, initialPixelRatio));
    };

    updateSiteScale();
    browserWindow.addEventListener('resize', updateSiteScale, { passive: true });
}