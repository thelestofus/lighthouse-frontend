import type { ReactElement } from 'react'
import styles from './Icon.module.css'

export type IconName =
  | 'add'
  | 'arrowUpCircle'
  | 'badge'
  | 'bang'
  | 'bell'
  | 'board'
  | 'book'
  | 'chart'
  | 'check'
  | 'chevronDown'
  | 'chevronLeft'
  | 'chevronLeftLarge'
  | 'chevronRight'
  | 'chevronRightLarge'
  | 'circle'
  | 'clear'
  | 'clock'
  | 'close'
  | 'cross'
  | 'dash'
  | 'doc'
  | 'dots'
  | 'download'
  | 'edit'
  | 'expand'
  | 'external'
  | 'eye'
  | 'file'
  | 'globe'
  | 'half'
  | 'home'
  | 'inbox'
  | 'list'
  | 'lock'
  | 'mic'
  | 'micOff'
  | 'logo'
  | 'modified'
  | 'panel'
  | 'plus'
  | 'question'
  | 'rocky'
  | 'search'
  | 'stop'
  | 'send'
  | 'shield'
  | 'signOut'
  | 'sliders'
  | 'sortAsc'
  | 'sortDesc'
  | 'sortNone'
  | 'sync'
  | 'thumbDown'
  | 'thumbUp'
  | 'upload'
  | 'users'

interface IconDefinition {
  viewBox: number
  body: ReactElement
}

export const ICONS: Record<IconName, IconDefinition> = {
  add: { viewBox: 16, body: <><path d="M8 3.5v9M3.5 8h9" /></> },
  arrowUpCircle: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="M8 10.8V5.4M5.6 7.6 8 5.2l2.4 2.4" /></> },
  badge: { viewBox: 18, body: <><circle cx="9" cy="7" r="4.5" /><path d="m6.5 11-1 5L9 14l3.500 2-1-5" /></> },
  bang: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="M8 4.8v3.8M8 11.1v.1" /></> },
  bell: { viewBox: 18, body: <><path d="M4.500 12.500V8a4.500 4.500 0 0 1 9 0v4.500l1 1h-11zM7.500 15.500h3" /></> },
  board: { viewBox: 18, body: <><path d="m3 5 1.500 1.500L7 4M3 12l1.500 1.500L7 11M10 5.500h5M10 12.500h5" /></> },
  book: { viewBox: 16, body: <><path d="M3 3.5c2-1 4-1 5 .5 1-1.5 3-1.5 5-.5v9c-2-1-4-1-5 .5-1-1.5-3-1.5-5-.5z" /><path d="M8 4v9" /></> },
  chart: { viewBox: 18, body: <><path d="M3 15V9M9 15V3M15 15V6.500" /></> },
  check: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="m5.3 8.2 1.9 1.9 3.5-4" /></> },
  chevronDown: { viewBox: 16, body: <><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></> },
  chevronLeft: { viewBox: 16, body: <><path d="M10 4 6 8l4 4" /></> },
  chevronLeftLarge: { viewBox: 18, body: <><path d="M11 4 6 9l5 5" /></> },
  chevronRight: { viewBox: 16, body: <><path d="m6 4 4 4-4 4" /></> },
  chevronRightLarge: { viewBox: 18, body: <><path d="m7 4 5 5-5 5" /></> },
  circle: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /></> },
  clear: { viewBox: 16, body: <><path d="m4.5 4.5 7 7M11.5 4.5l-7 7" /></> },
  clock: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="M8 4.6V8l2.3 1.5" /></> },
  close: { viewBox: 16, body: <><path d="m3.5 3.5 9 9M12.5 3.5l-9 9" /></> },
  thumbUp: { viewBox: 16, body: <><path d="M5 7v6.5H2.5V7H5Z" /><path d="M5 7l2.6-4.6c.3-.6 1-.8 1.5-.5.5.3.7.8.6 1.4L9.2 6H13c.8 0 1.4.7 1.3 1.5l-.8 4.7c-.1.7-.7 1.3-1.4 1.3H5" /></> },
  thumbDown: { viewBox: 16, body: <><path d="M5 9V2.5H2.5V9H5Z" /><path d="M5 9l2.6 4.6c.3.6 1 .8 1.5.5.5-.3.7-.8.6-1.4L9.2 10H13c.8 0 1.4-.7 1.3-1.5l-.8-4.7c-.1-.7-.7-1.3-1.4-1.3H5" /></> },
  cross: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="m5.8 5.8 4.4 4.4M10.2 5.8l-4.4 4.4" /></> },
  dash: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="M5.3 8h5.4" /></> },
  doc: { viewBox: 18, body: <><path d="M3 3h12v12H3zM6 7h6M6 10.5h4" /></> },
  dots: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="M5.200 8h.01M8 8h.01M10.800 8h.01" /></> },
  download: { viewBox: 16, body: <><path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11" /></> },
  expand: { viewBox: 18, body: <><path d="M10.5 3h4.5v4.5M15 3l-5.5 5.5M7.5 15H3v-4.5M3 15l5.5-5.5" /></> },
  edit: { viewBox: 16, body: <><path d="M10.6 2.9 13.1 5.4 6.2 12.3 3.2 12.8 3.7 9.8z" /></> },
  external: { viewBox: 16, body: <><path d="M9 2.5h4.5V7M13.5 2.5 7.5 8.5M12 9.5v4H2.5V4h4" /></> },
  eye: { viewBox: 16, body: <><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" /><circle cx="8" cy="8" r="2" /></> },
  file: { viewBox: 16, body: <><path d="M4 1.5h5.5L13 5v9.5H4z" /><path d="M9.5 1.5V5H13" /></> },
  globe: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="M1.5 8h13M8 1.5c1.8 1.9 2.6 4.1 2.6 6.5S9.8 12.6 8 14.5C6.2 12.6 5.4 10.4 5.4 8S6.2 3.4 8 1.5z" /></> },
  half: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="M8 1.500a6.500 6.500 0 0 1 0 13z" fill="currentColor" /></> },
  home: { viewBox: 18, body: <><path d="M2.5 8 9 2.5 15.5 8v7.5H11v-4H7v4H2.5z" /></> },
  inbox: { viewBox: 18, body: <><path d="M2.5 10.5 4.5 3h9l2 7.5V15h-13zM2.5 10.5H6l1 2h4l1-2h3.5" /></> },
  list: { viewBox: 18, body: <><path d="M6 4.500h9M6 9h9M6 13.500h9M3 4.500h.01M3 9h.01M3 13.500h.01" /></> },
  lock: { viewBox: 16, body: <><rect x="3.500" y="7" width="9" height="6.500" rx="1.500" /><path d="M5.500 7V5a2.500 2.500 0 0 1 5 0v2" /></> },
  logo: { viewBox: 24, body: <><path d="M8.200 21 9.700 10h4.600l1.500 11zM9.700 10V6L12 4l2.300 2v4M6.500 7 2.500 5.500M6.500 9.500l-4 1.500M17.500 7l4-1.500M17.500 9.500l4 1.500" /></> },
  mic: { viewBox: 18, body: <><path d="M9 2.500a2.500 2.500 0 0 0-2.500 2.500v4a2.500 2.500 0 0 0 5 0V5A2.500 2.500 0 0 0 9 2.500zM4.500 8.500a4.500 4.500 0 0 0 9 0M9 13v2.500" /></> },
  micOff: { viewBox: 18, body: <><path d="M11.500 7.500V5a2.500 2.500 0 0 0-4.600-1.400M6.500 7v2a2.500 2.500 0 0 0 4 2M4.500 8.500a4.500 4.500 0 0 0 7.600 3.300M13.500 8.500a4.500 4.500 0 0 1-.300 1.600M9 13v2.500M3 3l12 12" /></> },
  modified: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="M8 5 11 10.500H5z" /></> },
  panel: { viewBox: 16, body: <><rect x="2" y="2.5" width="12" height="11" rx="2" /><path d="M6.5 2.5v11" /></> },
  rocky: { viewBox: 24, body: <><path fill="currentColor" stroke="none" fillRule="evenodd" d="M2.4 14.8C2.4 10.1 5.9 6.2 11 5.7 16.4 5.2 21.6 8.2 21.6 13.6 21.6 18.4 17.8 21.2 12.2 21.2 6.8 21.2 2.4 19.2 2.4 14.8zM12.6 2Q14.3 8.3 19 10.6Q14.3 12.9 12.6 19.2Q10.9 12.9 6.2 10.6Q10.9 8.3 12.6 2z" /><path className={styles.spark} stroke="none" transform="translate(12.6 10.6) scale(0.72) translate(-12.6 -10.6)" d="M12.6 2Q14.3 8.3 19 10.6Q14.3 12.9 12.6 19.2Q10.9 12.9 6.2 10.6Q10.9 8.3 12.6 2z" /></> },
  plus: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="M8 5.300v5.400M5.300 8h5.400" /></> },
  question: { viewBox: 16, body: <><circle cx="8" cy="8" r="6.5" /><path d="M6.3 6.4a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.7.5-.7 1M8 11.300v.1" /></> },
  search: { viewBox: 18, body: <><circle cx="8" cy="8" r="5.5" /><path d="m12.2 12.2 3.3 3.3" /></> },
  stop: { viewBox: 18, body: <rect x="3" y="3" width="12" height="12" rx="2" fill="currentColor" stroke="none" /> },
  send: { viewBox: 18, body: <><path d="M9 14.5v-11M4.5 8 9 3.5 13.5 8" /></> },
  shield: { viewBox: 18, body: <><path d="M9 2.500 14.500 4.500v4c0 3.500-2.300 5.800-5.500 7-3.200-1.200-5.500-3.500-5.500-7v-4z" /></> },
  signOut: { viewBox: 16, body: <><path d="M6.5 2.5h-3v11h3M10.5 5l3 3-3 3M13.5 8h-7" /></> },
  sliders: { viewBox: 18, body: <><path d="M3 5.500h6M13 5.500h2M3 12.500h2M9 12.500h6" /><circle cx="11" cy="5.500" r="2" /><circle cx="7" cy="12.500" r="2" /></> },
  sortAsc: { viewBox: 16, body: <><path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" /></> },
  sortDesc: { viewBox: 16, body: <><path d="M8 3.5v9M4.5 9 8 12.5 11.5 9" /></> },
  sortNone: { viewBox: 16, body: <><path d="M5.5 6 8 3.5 10.5 6M5.5 10 8 12.5 10.5 10" /></> },
  sync: { viewBox: 18, body: <><path d="M15 7A6.300 6.300 0 0 0 3.500 6M3 11a6.300 6.300 0 0 0 11.500 1M3.200 2.800V6h3.200M14.800 15.200V12h-3.200" /></> },
  upload: { viewBox: 18, body: <><path d="M9 12V3M5.500 6.500 9 3l3.500 3.500M3 12v3h12v-3" /></> },
  users: { viewBox: 18, body: <><circle cx="7" cy="6" r="3" /><path d="M2 15c0-3 2-4.500 5-4.500s5 1.500 5 4.500M12 3.500a2.800 2.800 0 0 1 0 5M13.500 11c1.700.5 2.500 2 2.500 4" /></> },
}
