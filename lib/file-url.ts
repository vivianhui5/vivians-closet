// A stored image is either a full URL (Vercel Blob) or a file name in data/images served by /files.
export const fileUrl = (ref: string) => (/^https?:\/\//.test(ref) ? ref : `/files/${ref}`);
