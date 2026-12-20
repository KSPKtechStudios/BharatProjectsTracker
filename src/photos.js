// A self-contained HTML export can also provide embedded images.
export const image = (id) => globalThis.bharatPhotos?.[id] ?? './photos/' + id + '.jpg'
