export function isPortrait() { 
    const hasMobile = document.body.classList.contains('mobile');
    const hasDesktop = document.body.classList.contains('desktop');
    if (!(hasMobile || hasDesktop)) return false;
    return document.body.classList.contains('mobile'); 
}

export function onOrientationChanged(callback) {
    let wasMobile = isPortrait();

    return onClassChange(document.body, () => {
        const isMobile = isPortrait();
        if (isMobile !== wasMobile) {
            wasMobile = isMobile;
            callback(isMobile);
        }
    });
}

export const generateHash = (string) => {
    let hash = 0;
    for (const char of string) {
        hash = (hash << 5) - hash + char.charCodeAt(0);
        hash |= 0; // Constrain to 32bit integer
    }
    return hash;
};


// Prepends parent directories to all URLs in a DOM

const LOCAL_ATTRS = {
    href:   'a, link',
    src:    'img, video, audio, source, iframe, embed, script, input',
    srcset: 'img, source',
    poster: 'video',
    data:   'object',
    action: 'form',
    cite:   'blockquote',
};

const isLocal = url => !!url && !/^\s*([a-z][a-z\d+.-]*:|\/\/|#)/i.test(url);

export function   prependToPaths(container, prefix) {
    const fix = url => isLocal(url) ? prefix + url.trim() : url;

    for (const [attr, tags] of Object.entries(LOCAL_ATTRS)) {
        container.querySelectorAll(`:is(${tags})[${attr}]`).forEach(el => {
            const val = el.getAttribute(attr);
            el.setAttribute(attr, attr === 'srcset'
                ? val.replace(/(\s*)(\S*[^,\s])([^,]*,?)/g, (_, space, url, rest) => space + fix(url) + rest)
                : fix(val));
        });
    }
}

export function getFileExtension(path) {
    const urlObj = new URL(path);
    const filename = urlObj.pathname.split('/').pop();
    const dot = filename.lastIndexOf('.');
    return dot > 0 ? filename.slice(dot + 1).toLowerCase() : '';
}

export function waitForClick(element) {
    return new Promise(resolve => {
        element.addEventListener('pointerup', resolve, { once: true });
    });
}

export function waitForAnyClick(elements) {
    return new Promise(resolve => {
        const handler = (e) => {
            elements.forEach(b => b.removeEventListener('pointerup', handler));
            resolve(e);
        };
        elements.forEach(b => b.addEventListener('pointerup', handler));
    });
}

// Wait for element resources to load

function settled(el, events, alreadyDone, timeout) {
    if (alreadyDone) return Promise.resolve();
    return new Promise(resolve => {
        const done = () => { clearTimeout(timer); resolve(); };
        const timer = setTimeout(done, timeout);
        events.forEach(e => el.addEventListener(e, done, { once: true }));
    });
}

export function waitForResources(root, timeout = 5000) {
    const find = selector => [...root.querySelectorAll(selector)];
    const wait = (el, events, done = false) => settled(el, events, done, timeout);

    return Promise.all([
        ...find('img:not([loading="lazy"])')
            .map(el => wait(el, ['load', 'error'], el.complete)),
        ...find('video:not([preload="none"]), audio:not([preload="none"])')
            .map(el => wait(el, ['loadedmetadata', 'error'], el.readyState >= 1 || el.error)),
        ...find('iframe[src]:not([loading="lazy"]), iframe[srcdoc]:not([loading="lazy"]), embed[src], object[data]')
            .map(el => wait(el, ['load', 'error'])),
        ...find('link[rel="stylesheet"]')
            .map(el => wait(el, ['load', 'error'], el.sheet)),
        document.fonts.ready,
    ]);
}

// https://seanmcp.com/articles/listen-for-class-change-in-javascript/
export function onClassChange(node, callback) {
    let lastClassString = node.classList.toString();

    const mutationObserver = new MutationObserver((mutationList) => {
        for (const item of mutationList) {
            if (item.attributeName === "class") {
                const classString = node.classList.toString();
                if (classString !== lastClassString) {
                    callback(mutationObserver);
                    lastClassString = classString;
                    break;
                }
            }
        }
    });

    mutationObserver.observe(node, { attributes: true });

    return mutationObserver;
}