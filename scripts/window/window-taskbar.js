import { desktopIconData } from "../desktop/desktop-data.js";
import { resourceUrl } from "../resources-url.js";

export function initWindowTaskbar(windowsContainer, toggleMinimized, focusWindow) {
    const taskbarWindows = document.getElementById('taskbar-windows');
    const initializedWindows = new Set();

    function render() {
        const buttons = getTaskbarWindows(windowsContainer, initializedWindows).map(windowE => {
            const name = windowE.dataset.name;
            const title = windowE.querySelector('.window-title')?.textContent?.trim() || name;
            const iconPath = desktopIconData.windows[name]?.['desktop-icon'];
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

    const observer = new MutationObserver(() => {
        for (const windowE of initializedWindows) {
            if (!windowsContainer.contains(windowE)) initializedWindows.delete(windowE);
        }
        render();
    });
    observer.observe(windowsContainer, { childList: true });

    render();
}

function getTaskbarWindows(windowsContainer, initializedWindows) {
    return Array.from(windowsContainer.children)
        .filter(windowE => initializedWindows.has(windowE));
}