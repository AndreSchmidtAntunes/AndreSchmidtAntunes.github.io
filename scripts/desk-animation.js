export function waitForAnimation(element, animationName) {
    return new Promise(resolve => {
        const finish = event => {
            if (event.target !== element || event.animationName !== animationName) return;

            element.removeEventListener('animationend', finish);
            element.removeEventListener('animationcancel', finish);
            resolve(event.type === 'animationend');
        };

        element.addEventListener('animationend', finish);
        element.addEventListener('animationcancel', finish);
    });
}