export function IsPortrait() {
    return document.body.classList.contains('mobile');
}

export const generateHash = (string) => {
    let hash = 0;
    for (const char of string) {
        hash = (hash << 5) - hash + char.charCodeAt(0);
        hash |= 0; // Constrain to 32bit integer
    }
    return hash;
};

export function openInNewTab(url) {
    window.open(url, "_blank", "noopener,noreferrer");
}