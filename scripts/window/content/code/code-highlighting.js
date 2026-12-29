import { CopyButtonPlugin } from '../../../highlight/plugins/highlightjs-copy/highlightjs-copy.esm.js';
import { loadTypes, highlightCustomTypes } from './highlight-custom-types.js';
import customTypes from './custom-types.json' with { type: 'json' };
import { resourceUrl } from "../../../resources-url.js";
import {getFileExtension} from "../../../utils.js";

const copyButtonPlugin = new CopyButtonPlugin({
    autohide: true
});
let highlighterPromise;

if (customTypes)
    await loadTypes(new URL('./custom-types.json', import.meta.url));

export function initCodeHighlighting(windowsContainer) {
    windowsContainer.addEventListener('window-spawned', event => {
        const windowContent = event.detail.querySelector('.window-content');
        windowContent.waitUntil(
            includeCodeFromLink(event.detail).then(() => highlightAllCodeInWindow(event.detail))
        );
    });
}

async function highlightAllCodeInWindow(windowE) {
    const codes = windowE.querySelectorAll('pre > code');
    const needsHighlighting = Array.from(codes).some(element => element.dataset.highlighted !== 'yes');
    const hljs = needsHighlighting ? await loadHighlighter() : null;

    codes.forEach(element => {
        if (element.dataset.highlighted === 'yes') {
            const languageClass = Array.from(element.classList)
                .find(className => className.startsWith('language-'));
            const language = languageClass?.slice('language-'.length);

            if (language) highlightCustomTypes(element, language);
            copyButtonPlugin['after:highlightElement']({ el: element, text: element.textContent });
        } else {
            hljs.highlightElement(element);
        }
        addLineNumbers(element);
    });
}

function loadHighlighter() {
    if (!highlighterPromise) {
        highlighterPromise = Promise.all([
            import('../../../highlight/es/highlight.min.js'),
            import('../../../highlight/es/languages/csharp.min.js'),
            import('../../../highlight/es/languages/cpp.min.js')
        ]).then(([hljsModule, csharpModule, cppModule]) => {
            const hljs = hljsModule.default;
            hljs.registerLanguage('csharp', csharpModule.default);
            hljs.registerLanguage('cpp', cppModule.default);
            hljs.addPlugin(copyButtonPlugin);

            if (customTypes) {
                hljs.addPlugin({
                    'after:highlightElement': ({ el, result }) => {
                        if (result.language) highlightCustomTypes(el, result.language);
                    }
                });
            }

            return hljs;
        });
    }

    return highlighterPromise;
}

function addLineNumbers(codeEl) {
    // Split the highlighted HTML on newlines
    // (spans that cross lines are rare in C#/C++, but see the note below)
    const lines = codeEl.innerHTML.replace(/\n$/, '').split('\n');
    codeEl.innerHTML = lines
        .map(line => `<span class="line">${line || ' '}</span>`)
        .join('');
    codeEl.classList.add('numbered');
}

const response = await fetch(resourceUrl('json/desktop-list.json'));
if (!response.ok) throw new Error(`Could not load desktop data: ${response.status}`);
const codeClassFromFileExtensionData = await response.json();

function includeCodeFromLink(windowE) {
    const links = [...windowE.querySelectorAll('a.include-code')];

    return Promise.all(links.map(async link => {
        try {
            const res = await fetch(link.href);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const pre = document.createElement('pre');
            const code = document.createElement('code');
            
            const fileExtension = getFileExtension(link.href);
            const lang = codeClassFromFileExtensionData[fileExtension] ?? fileExtension;
            code.className = `language-${lang}`;

            code.dataset.constants = link.dataset.constants;
            
            code.textContent = await res.text();
            pre.append(code);
            link.replaceWith(pre);
        } catch (err) {
            console.error(`Could not load ${link.href}:`, err);
        }
    }));
}
