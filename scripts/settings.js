import { isPortrait } from "./utils.js";

let defaultSettings = {};

export function initSettings() {
    initStoredValue('data-settings-checkbox-overlay-effects', isPortrait() ? "false" : "true");

    initStoredValue('data-settings-range-master-volume', '75');
    initStoredValue('data-settings-range-pc-volume', '30');
    initStoredValue('data-settings-range-ambient-volume', '35');
    
    initStoredValue('data-settings-radio-clock-type', "auto");
}

export function onSettingsValueChanged(bodyAttribute, callback) {

    const apply = () => {
        const value = document.body.getAttribute(bodyAttribute);
        if (value) callback(value);
    };

    apply();
    
    const observer = new MutationObserver(apply);
    observer.observe(document.body, { attributeFilter: [bodyAttribute] });
    return observer;
}

export function initCheckbox(checkboxElement, bodyAttribute = '') {
    let _bodyAttribute = bodyAttribute === '' ? `data-setting-${checkboxElement.id}` : bodyAttribute;
    
    if (!_bodyAttribute.startsWith('data-')) 
        _bodyAttribute = `data-${_bodyAttribute}`;
    
    checkboxElement.addEventListener('change', e => {
        const value = e.target.checked ? "true" : "false";
        document.body.setAttribute(_bodyAttribute, value);
        localStorage.setItem(_bodyAttribute, value);
    });
    
    checkboxElement.checked = document.body.getAttribute(_bodyAttribute) === 'true';
}

export function initRange(rangeElement, bodyAttribute = '', valueElement = undefined, resetButtonElement = undefined) {
    let _bodyAttribute = bodyAttribute === '' ? `data-setting-${rangeElement.id}` : bodyAttribute;

    if (!_bodyAttribute.startsWith('data-'))
        _bodyAttribute = `data-${_bodyAttribute}`;
    
    function valueChanged(value) {
        if (valueElement) 
            valueElement.textContent = value;
        
        if (resetButtonElement)
            resetButtonElement.style.display = defaultSettings[bodyAttribute] === value ? 'none' : 'block';
    }
    
    rangeElement.value = document.body.getAttribute(_bodyAttribute);
    valueChanged(rangeElement.value);
    
    rangeElement.addEventListener('change', e => {
        const value = e.target.value;
        document.body.setAttribute(_bodyAttribute, value);
        localStorage.setItem(_bodyAttribute, value);

        valueChanged(value);
    });

    if (resetButtonElement) {
        resetButtonElement.addEventListener('click', e => {
            const value = defaultSettings[bodyAttribute];
            document.body.setAttribute(_bodyAttribute, value);
            localStorage.setItem(_bodyAttribute, value);
            rangeElement.value = value;
            valueChanged(value);
        })
    }
}

export function initRadios(name, bodyAttribute = '', callbackOnChange = undefined) {

    let _bodyAttribute = bodyAttribute === '' ? `data-setting-${name}` : bodyAttribute;

    if (!_bodyAttribute.startsWith('data-'))
        _bodyAttribute = `data-${_bodyAttribute}`;

    const query = `input[name="${name}"]`;
    const radios = document.querySelectorAll(query);

    // Source - https://stackoverflow.com/a/8997289
    // Posted by Michal, modified by community. See post 'Timeline' for change history
    // Retrieved 2026-12-30, License - CC BY-SA 4.0
    var prev = null;
    for (let i = 0; i < radios.length; i++) {
        radios[i].addEventListener('change', function() {
            if (this !== prev) {
                prev = this;
                const value = this.value;
                document.body.setAttribute(_bodyAttribute, value);
                localStorage.setItem(_bodyAttribute, value);

                callbackOnChange ? callbackOnChange(value) : null;
            }
        });
    }
    
    for (let radio of radios) {
        if (radio.value === document.body.getAttribute(_bodyAttribute)) {
            radio.checked = true;
        }
    }
}

function initStoredValue(bodyAttribute, defaultValue) {
    let _bodyAttribute = bodyAttribute;

    if (!_bodyAttribute.startsWith('data-'))
        _bodyAttribute = `data-${_bodyAttribute}`;

    const storedValue = localStorage.getItem(_bodyAttribute)
    if (storedValue !== null) {
        document.body.setAttribute(_bodyAttribute, storedValue);
    }
    else {
        document.body.setAttribute(_bodyAttribute, defaultValue);
        localStorage.setItem(_bodyAttribute, defaultValue);
    }

    defaultSettings[bodyAttribute] = defaultValue;
}

