let windowData = {};
let windowOperations;

const defaultStateStr = "{\"1619315672\":{\"name\":\"about-me\",\"top\":\"10cqh\",\"left\":\"22cqw\",\"width\":\"61cqw\",\"height\":\"76cqh\",\"zIndex\":\"\",\"isMaximised\":false,\"scrollTop\":0}}";
const defaultState = JSON.parse(defaultStateStr);

function onWindowStateChanged(windowE) {
    if (!windowE.id) return;
    
    const name = windowE.dataset.name;
    const top = windowE.style.top;
    const left = windowE.style.left;
    const width = windowE.style.width;
    const height = windowE.style.height;
    const zIndex = windowE.style.zIndex;
    const isMaximised = windowE.classList.contains('window-maximized');

    const scrollTop = windowE.dataset.loaded
        ? windowE.querySelector('.window-content').scrollTop
        : windowData[windowE.id]?.scrollTop ?? 0;
    
    windowData[windowE.id] = { name, top, left, width, height, zIndex, isMaximised, scrollTop };
    localStorage.setItem("desktop-state", JSON.stringify(windowData));
}

function onWindowRemoved(windowE) {
    if (!windowE.id) return;

    delete windowData[windowE.id];

    localStorage.setItem("desktop-state", JSON.stringify(windowData));
}

function getStoredState() {
    let state;
    
    try {
        state = JSON.parse(localStorage.getItem("desktop-state"));
    } catch { state = null; }
    
    return state;
}

export function setDesktopState(state, animate = true) {
    if (!state) throw new Error('Desktop state is missing');
    if (!windowOperations) throw new Error('Window data manager is not initialized');

    windowOperations.clearAllWindows();
    
    windowData = state ?? windowData;

    Object.values(windowData)
        .sort((a, b) => a.zIndex - b.zIndex)
        .forEach(state => windowOperations.spawnOrFocusWindow(state.name, state, animate));
}

export function setupWindowDataManager(windowsContainer, operations) {
    windowOperations = operations;
    windowsContainer.addEventListener('window-state-changed', (event) => onWindowStateChanged(event.detail));
    windowsContainer.addEventListener('window-spawned', (event) => onWindowStateChanged(event.detail));
    windowsContainer.addEventListener('window-removed', (event) => onWindowRemoved(event.detail));

    setDesktopState(getStoredState() ?? defaultState, false);
}