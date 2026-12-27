const publicRootUrl = new URL('../', import.meta.url);
export const resourcesUrl = new URL('resources/', publicRootUrl);

export function resourceUrl(path) {
    const relativePath = path.replace(/^\/?resources\//, '').replace(/^\/+/, '');
    return new URL(relativePath, resourcesUrl);
}