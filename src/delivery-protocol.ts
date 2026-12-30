// File references remain data. This intentionally does not interpret HTML, URL
// schemes, relative browser URLs, or text between Markdown code fences.
export type FileCard = { name: string; description?: string; presented: boolean }
export type FileLink = { from: number; through: number; label: string; index: number }
export type MessageFiles = { cards: FileCard[]; links: FileLink[] }
export type OpenFile = { ticket: string; name: string; bytes: number; mime: string; view: 'text' | 'pdf' | 'image' | 'audio' | 'video' | 'download' }
export const fileLimit = 32
export const textPreviewBytes = 128 * 1024
