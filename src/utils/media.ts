/** Is this address a video (MP4 / WebM)? GIFs count as pictures. */
export const isVideo = (src?: string) => !!src && (/\.(mp4|webm)(\?|#|$)/i.test(src) || src.startsWith("data:video/"));

/** First picture (not video) in a list — link previews and Google need a picture. */
export const stillOf = (list: (string | undefined)[]) => list.find((x) => !!x && !isVideo(x));
