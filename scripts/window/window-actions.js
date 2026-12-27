import { IsPortrait } from "../utils.js";

export function createWindowActions(windowsContainerE) {
    let windowOrderList = [];
    let storedScrollTop = 0;
    const pendingCloseTimers = new WeakMap();

    function clearAllWindows() {
        for (const windowId of windowOrderList) {
            document.getElementById(windowId).remove();
        }
    }

    function closeWindow(windowE) {
        if (pendingCloseTimers.has(windowE)) return;

        windowE.dataset.closing = 'true';
        
        windowsContainerE.dispatchEvent(
            new CustomEvent('window-removal-started', {
                detail: windowE
            })
        );
        
        const windowIndex = windowOrderList.indexOf(windowE.id.toString());
        if (windowIndex >= 0) windowOrderList.splice(windowIndex, 1);

        const closeTimer = setTimeout(() => {
            pendingCloseTimers.delete(windowE);
            windowsContainerE.dispatchEvent(
                new CustomEvent('window-removed', {
                    detail: windowE
                })
            );
            windowE?.remove();
        }, 500);
        pendingCloseTimers.set(windowE, closeTimer);
        playAnimation(windowE, 'close-animation');
    }

    function cancelCloseWindow(windowE) {
        const closeTimer = pendingCloseTimers.get(windowE);
        if (closeTimer === undefined) return false;

        clearTimeout(closeTimer);
        pendingCloseTimers.delete(windowE);
        delete windowE.dataset.closing;
        windowE.classList.remove('close-animation', 'active-window');
        windowsContainerE.dispatchEvent(
            new CustomEvent('window-close-cancelled', {
                detail: windowE
            })
        );

        return true;
    }

    function toggleMaximized(button, windowE) {
        const isMaximized = windowE.classList.toggle('window-maximized');
        button.textContent = isMaximized ? '󰖲' : '󰖯';

        if (IsPortrait()) {
            if (isMaximized)
                storedScrollTop = windowsContainerE.scrollTop;

            windowsContainerE.classList.toggle('scroll', !isMaximized);
            windowsContainerE.scrollTop = 0;
            putOnTop(isMaximized ? windowE : windowsContainerE.firstElementChild, 200,
                () => {
                    if (!isMaximized)
                        windowsContainerE.scrollTop = storedScrollTop;
                });
        }
        else {
            windowE.classList.add('animating');
            windowE.addEventListener('transitionend', () => {
                windowE.classList.remove('animating');
                windowsContainerE.dispatchEvent(
                    new CustomEvent('window-state-changed', {
                        detail: windowE
                    })
                );
            }, { once: true });
        }
    }

    function setWindowTaskbarPosition(windowE) {
        const taskbarWindowsE = document.getElementById('taskbar-windows');
        const taskbarItemE = Array.from(taskbarWindowsE?.children ?? [])
            .find(item => item.dataset.windowName === windowE.dataset.name);
        const containingBlockE = windowE.offsetParent;

        if (!taskbarItemE || !containingBlockE) return;

        const position = getWindowTaskbarPosition(
            { width: windowE.offsetWidth, height: windowE.offsetHeight },
            taskbarItemE.getBoundingClientRect(),
            containingBlockE.getBoundingClientRect(),
            containingBlockE
        );

        windowE.style.setProperty('--window-taskbar-pos-x', `${position.x}px`);
        windowE.style.setProperty('--window-taskbar-pos-y', `${position.y}px`);
    }
    
    function toggleMinimized(windowE, force) {
        const wasMinimized = windowE.classList.contains('window-minimized');
        const isMinimized = force ?? !wasMinimized;

        if (wasMinimized === isMinimized) return isMinimized;

        setWindowTaskbarPosition(windowE);

        windowE.classList.remove('open-animation');
        windowE.classList.add('animating');
        void windowE.offsetWidth;

        const finishTransition = event => {
            if (event.target !== windowE || event.propertyName !== 'scale') return;

            windowE.removeEventListener('transitionend', finishTransition);
            windowE.classList.remove('animating');
            windowsContainerE.dispatchEvent(
                new CustomEvent('window-state-changed', {
                    detail: windowE
                })
            );
        };

        windowE.addEventListener('transitionend', finishTransition);
        windowE.classList.toggle('window-minimized', isMinimized);

        const isActive =  windowE.classList.contains('active-window');
        
        if (isActive && isMinimized) {
            const nextWindow = [...windowOrderList]
                .reverse()
                .map(id => document.getElementById(id))
                .find(candidate =>
                    candidate &&
                    candidate !== windowE &&
                    !candidate.classList.contains('window-minimized')
                );

            if (nextWindow) 
                setActiveWindow(nextWindow);        
        }
        
        return isMinimized;
    }
    
    function focusWindow(windowE, animate = true) {
        
        const isMinimized = windowE.classList.contains('window-minimized');

        if (isMinimized) 
            toggleMinimized(windowE, false);

        const isActive =  windowE.classList.contains('active-window');

        if (isActive) {
            if (animate && !isMinimized) playAnimation(windowE, 'alert-animation')
        }
        else setActiveWindow(windowE);
    }

    // Source - https://stackoverflow.com/a/77288314
    // Posted by CodeNStuff
    // Retrieved 2026-10-12, License - CC BY-SA 4.0
    function putOnTop(win, animTime, onTick) {
        const items = [...windowsContainerE.children];
        const topIdx = items.indexOf(win);
        if (topIdx < 0) return;

        const oldState = items.map(elem => elem.getBoundingClientRect());
        items.forEach((elem, idx) => elem.classList.toggle('top-window', idx === topIdx));
        const newState = items.map(elem => elem.getBoundingClientRect());

        items.map((elem, idx) => {
            const deltaX = oldState[idx].left - newState[idx].left;
            const deltaY = oldState[idx].top - newState[idx].top;

            let anim = elem.animate(
                [{ transformOrigin: 'top left', transform: `translate(${deltaX}px, ${deltaY}px)` },
                    { transformOrigin: 'top left', transform: 'none' }],
                { duration: animTime, easing: 'ease', fill: 'both' }
            );

            function update() {
                onTick?.();

                if (anim.playState === "running") {
                    requestAnimationFrame(update);
                }
            }
            requestAnimationFrame(update);
        });
    }

    function setActiveWindow(windowE) {
        if (!windowE) return;
        let windowIndex = windowOrderList.indexOf(windowE.id.toString());

        if (windowE.classList.contains('active-window'))
            return;

        document.getElementById(windowOrderList.at(-1))
            ?.classList.remove('active-window');

        if (windowIndex > -1) {
            windowOrderList.splice(windowIndex, 1);
        }

        windowOrderList.push(windowE.id.toString());

        document.getElementById(windowOrderList.at(-1))
            ?.classList.add('active-window');

        for (let i = 0; i < windowOrderList.length; i++) {
            let iwindowE = document.getElementById(windowOrderList.at(i));
            if (!iwindowE) return;

            iwindowE.style.zIndex = "" + i;

            windowsContainerE.dispatchEvent(
                new CustomEvent('window-state-changed', {
                    detail: iwindowE
                })
            );
        }
    }

    function playAnimation(el, animationClassName) {
        const animationClasses = ["open-animation", "alert-animation", "close-animation"];
        animationClasses.forEach(animationClass => el.classList.remove(animationClass));
        void el.offsetWidth;
        el.classList.add(animationClassName);
    }

    return {
        clearAllWindows,
        cancelCloseWindow,
        closeWindow,
        focusWindow,
        toggleMinimized,
        playAnimation,
        putOnTop,
        registerRestoredWindow(windowE) {
            windowOrderList.push(windowE.id);
        },
        setActiveWindow,
        toggleMaximized
    };
}

export function getWindowTaskbarPosition(windowSize, taskbarRect, containingBlockRect, containingBlock) {
    return {
        x: taskbarRect.left + taskbarRect.width / 2 - containingBlockRect.left
            - (containingBlock.clientLeft ?? 0) + (containingBlock.scrollLeft ?? 0) - windowSize.width / 2,
        y: taskbarRect.top + taskbarRect.height / 2 - containingBlockRect.top
            - (containingBlock.clientTop ?? 0) + (containingBlock.scrollTop ?? 0) - windowSize.height / 2
    };
}