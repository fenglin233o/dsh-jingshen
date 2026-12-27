const paths = {
  phone: 'M7 3H4a1 1 0 0 0-1 1v1c0 8.84 7.16 16 16 16h1a1 1 0 0 0 1-1v-3a1 1 0 0 0-.76-.97l-4-1a1 1 0 0 0-1.03.34l-1.63 2.04a13.04 13.04 0 0 1-6.99-6.99l2.04-1.63a1 1 0 0 0 .34-1.03l-1-4A1 1 0 0 0 7 3Z',
  hangup: 'M2.6 14.6a1.5 1.5 0 0 1 0-2.1 13 13 0 0 1 18.8 0 1.5 1.5 0 0 1 0 2.1l-1.8 1.8a1.2 1.2 0 0 1-1.6.1l-2.6-1.9a1.2 1.2 0 0 1-.5-1v-1.4a9 9 0 0 0-5.8 0v1.4a1.2 1.2 0 0 1-.5 1l-2.6 1.9a1.2 1.2 0 0 1-1.6-.1Z',
  camera: 'M5.5 5.5h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3ZM15.5 10l4.6-2.8a1 1 0 0 1 1.4.9v7.8a1 1 0 0 1-1.4.9L15.5 14',
  cameraOff: 'M3 3l18 18M9.5 5.5h3a3 3 0 0 1 3 3v2L20 7.6a1 1 0 0 1 1.5.9v7m-7.4 2.55a3 3 0 0 1-1.6.45h-7a3 3 0 0 1-3-3v-7c0-.8.3-1.5.8-2',
  screen: 'M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 20.5h8m-4-3.5v3m-3-10 3-3 3 3m-3-3v6.5',
  screenOff: 'M3 3l18 18M9 4h10a2 2 0 0 1 2 2v9m-4 2H5a2 2 0 0 1-2-2V8m5 12.5h8m-4-3.5v3',
  flip: 'M3.5 10a8.7 8.7 0 0 1 15.2-3.5L21 9m0-5v5h-5M20.5 14a8.7 8.7 0 0 1-15.2 3.5L3 15m0 5v-5h5M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  film: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM10 9l5 3-5 3Z',
  back: 'm14 6-6 6 6 6',
  next: 'm10 6 6 6-6 6',
  close: 'm6 6 12 12M6 18 18 6',
  mic: 'M9 10V6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0v-1ZM5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6',
  muted: 'm3 3 18 18M9 9v2a3 3 0 0 0 4.5 2.6M9.8 4a3 3 0 0 1 5.2 2v4m-10 1a7 7 0 0 0 11 5.7m2.5-3.1c.3-.8.5-1.7.5-2.6M12 18v3m-3 0h6',
  stop: 'M7 7h10v10H7z',
}

export function MediaIcon({ name }: { name: keyof typeof paths }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}
