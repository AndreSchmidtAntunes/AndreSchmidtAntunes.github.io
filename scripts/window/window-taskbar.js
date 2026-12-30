import { resourceUrl } from "../resources-url.js";
import { desktopData } from "../desktop/desktop-data.js";
import {isPortrait, onOrientationChanged} from "../utils.js";

const taskbarWindows = document.getElementById('taskbar-windows');
const taskbarClock = document.getElementById('taskbar-clock');

export function initWindowTaskbar(windowsContainer, toggleMinimized, focusWindow) {
    const desktopQuery = window.matchMedia('(min-width: 640px)');
    const initializedWindows = new Set();

    function render() {
        const buttons = getTaskbarWindows(windowsContainer, initializedWindows).map(windowE => {
            const name = windowE.dataset.name;
            const title = windowE.querySelector('.window-title')?.textContent?.trim() || name;
            const iconPath = desktopData.windowIconPath(name);
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'taskbar-window';
            button.dataset.windowName = name;
            button.title = title;
            button.setAttribute('aria-label', title);
            button.setAttribute('aria-pressed', String(windowE.classList.contains('active-window')));

            if (iconPath) {
                const icon = document.createElement('img');
                icon.src = resourceUrl(iconPath).href;
                icon.alt = '';
                icon.setAttribute('aria-hidden', 'true');
                button.appendChild(icon);
            }

            const titleE = document.createElement('span');
            titleE.className = 'taskbar-window-title';
            titleE.textContent = title;
            button.appendChild(titleE);
            button.addEventListener('click', () => onClickButton(windowE, toggleMinimized, focusWindow));
            return button;
        });

        taskbarWindows.replaceChildren(...buttons);
        updateClockVisibility();
    }
    
    function onClickButton(windowE, toggleMinimized, focusWindow) {
        const isMinimized = windowE.classList.contains('window-minimized');
        const isActive =  windowE.classList.contains('active-window');
        
        if (isMinimized || !isActive) {
            focusWindow(windowE);
        }
        else
            toggleMinimized(windowE);
    }

    function updateActiveButtons() {
        taskbarWindows.querySelectorAll('.taskbar-window').forEach(button => {
            const windowE = Array.from(initializedWindows)
                .find(window => window.dataset.name === button.dataset.windowName);
            button.setAttribute('aria-pressed', String(windowE?.classList.contains('active-window') ?? false));
        });
    }

    windowsContainer.addEventListener('window-spawned', event => {
        initializedWindows.add(event.detail);
        render();
    });
    windowsContainer.addEventListener('window-removal-started', event => {
        initializedWindows.delete(event.detail);
        render();
    });
    windowsContainer.addEventListener('window-close-cancelled', event => {
        initializedWindows.add(event.detail);
        render();
    });
    windowsContainer.addEventListener('window-state-changed', updateActiveButtons);
    desktopQuery.addEventListener('change', updateClockVisibility);

    const resizeObserver = new ResizeObserver(updateClockVisibility);
    resizeObserver.observe(taskbarWindows.parentElement);

    const observer = new MutationObserver(() => {
        for (const windowE of initializedWindows) {
            if (!windowsContainer.contains(windowE)) initializedWindows.delete(windowE);
        }
        render();
    });
    observer.observe(windowsContainer, { childList: true });
    
    render();
    initDesktopClock();
}

export function updateDesktopClock() {
    updateClockValues();
    updateClockVisibility();
}

function getTaskbarWindows(windowsContainer, initializedWindows) {
    return Array.from(windowsContainer.children)
        .filter(windowE => initializedWindows.has(windowE));
}

function shouldHideTaskbarClock({ windowsWidthWithClock, windowsWidthWithoutClock, isOverflowing }) {
    return isPortrait() && (isOverflowing || windowsWidthWithoutClock > windowsWidthWithClock + 0.5);
}

function initDesktopClock() {
    updateClockValues();
    const remaining = 1000 - new Date().getMilliseconds();

    // Wait until the next exact second to start a 1-second update loop of the current time
    setTimeout(() => {
        setInterval(() => updateClockValues(), 1000);
    }, remaining);

    onOrientationChanged(updateDesktopClock);
}

function updateClockValues() {
    const clockType = document.body.dataset.settingsRadioClockType;
    const hideSeconds = isPortrait() || (clockType === 'small');

    let date = new Date();

    function resolveTimeText(value) {
        return (value <= 9 ? '0' : '') + value.toString();
    }

    const h = resolveTimeText(date.getHours());
    const m = resolveTimeText(date.getMinutes());
    const s = resolveTimeText(date.getSeconds());

    setClockText(`${h}:${m}` + (hideSeconds ? '' : `:${s}`));
}

function updateClockVisibility() {
    const clockType = document.body.dataset.settingsRadioClockType;

    // Use "auto" if using 'small' or 'large' while on mobile or using 'show' on desktop
    const autoTypes = isPortrait() ? ['small', 'large'] : ['show'];
    const filteredClockType = autoTypes.includes(clockType) ? 'auto' : clockType;

    switch (filteredClockType) {
        case 'hide': {
            taskbarClock.hidden = true;
            break;
        }
        case 'show':
        case 'small':
        case 'large':{

            taskbarClock.hidden = false;

            break;
        }
        case 'auto': { // Hide if taskbar is overflowing
            
            taskbarClock.hidden = false;

            const getWindowsWidth = () => Array.from(taskbarWindows.children)
                .reduce((width, button) => width + button.getBoundingClientRect().width, 0);
            const windowsWidthWithClock = getWindowsWidth();
            const isOverflowing = taskbarWindows.scrollWidth > taskbarWindows.clientWidth;

            taskbarClock.hidden = true;
            const windowsWidthWithoutClock = getWindowsWidth();
            taskbarClock.hidden = shouldHideTaskbarClock({
                windowsWidthWithClock,
                windowsWidthWithoutClock,
                isOverflowing
            });
            break;
        }
    }
}

// Sets the text in the desktop clock, keeping the clock text selected if it was selected before the text changed
function setClockText(text) {
    const el = document.getElementById('taskbar-clock-p');
    const node = el.firstChild;

    if (!node) {
        el.textContent = text;
        return;
    }

    if (node.data === text) return;

    const selection = window.getSelection();
    const { anchorNode, anchorOffset, focusNode, focusOffset } = selection;

    node.data = text;

    if (anchorNode === node || focusNode === node) {
        const clamp = (n, offset) => n === node ? Math.min(offset, text.length) : offset;

        selection.setBaseAndExtent(
            anchorNode, clamp(anchorNode, anchorOffset),
            focusNode, clamp(focusNode, focusOffset)
        );
    }
}