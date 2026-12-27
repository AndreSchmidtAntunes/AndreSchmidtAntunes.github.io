export function loadDeskImages(images, highPriorityImageId) {
    return Promise.all(Array.from(images, image => {
        if (!image.hasAttribute('src')) {
            const source = image.dataset.src;
            if (!source) return Promise.resolve();

            image.fetchPriority = image.id === highPriorityImageId ? 'high' : 'low';
            image.decoding = 'async';
            image.src = source;
        }

        if (image.complete) return decodeImage(image);

        return new Promise(resolve => {
            let finished = false;
            const finishLoading = () => {
                if (finished) return;
                finished = true;
                decodeImage(image).then(resolve);
            };
            image.addEventListener('load', finishLoading, { once: true });
            image.addEventListener('error', finishLoading, { once: true });
            if (image.complete) finishLoading();
        });
    }));
}

function decodeImage(image) {
    return typeof image.decode === 'function'
        ? image.decode().catch(() => {})
        : Promise.resolve();
}