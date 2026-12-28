export function IsPortrait() { return document.body.classList.contains('mobile'); }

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

export function prependToPaths(container, prefix) {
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
