export function initWindowEnvironment() {
    const desktopQuery = window.matchMedia('(min-width: 640px)');

    function updateDesktopClass(e) {
        const classList = document.body.classList;
        classList.toggle('desktop', e.matches);
        classList.toggle('mobile', !e.matches);
    }

    updateDesktopClass(desktopQuery);
    desktopQuery.addEventListener('change', updateDesktopClass);
}