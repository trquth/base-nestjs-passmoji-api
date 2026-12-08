/**
 * Demo data for integrating the Passmoji admin (base-react-passmoji-admin) with this API.
 * It mirrors the admin's own mock in `src/lib/api/mock.ts`. Demo only: every secret here is public.
 */
import type { IpState } from '../repositories/ip.repository.js';

export const DEMO_ADMIN_PASSCODE = '🚀🍉🔑🌙🐢🎈🌻🍎⚓🔔🍒🌈🐶🧊🎵🍋🌵⭐🚲🍄';

/** The two demo admins from the design's Settings › Admins. Demo only: their passcodes are public. */
export const DEMO_ADMINS = [
  {
    id: '00000000-0000-4000-8000-0000000000c1',
    name: 'Linh Admin',
    email: 'admin@example.com',
    role: 'owner' as const,
    passcode: DEMO_ADMIN_PASSCODE,
  },
  {
    id: '00000000-0000-4000-8000-0000000000c2',
    name: 'Mai Do',
    email: 'mai.do@example.com',
    role: 'admin' as const,
    passcode: '🐢🍋🔔🌈🚲🍇⭐🧊🎈🌽🔑🐱💧🍒🎵🌻⚓🍄🔥🥕',
  },
];

export interface DemoApp {
  id: string;
  name: string;
  platform: 'macOS app' | 'Web' | 'iOS' | 'Android';
  clientId: string;
  /** The secret a client app would send; shown here because this is demo data. */
  secret: string;
  redirectUri: string;
  scopes: ('profile' | 'email')[];
  enabled: boolean;
}

export const DEMO_APPS: DemoApp[] = [
  {
    id: '00000000-0000-4000-8000-0000000000a1',
    name: 'Dicto.',
    platform: 'macOS app',
    clientId: 'pm_dicto_7f3a91',
    secret: 'pm_sk_0d1c70a5e93b4f28a6c1d7e0b35f9a42',
    redirectUri: 'dicto://callback',
    scopes: ['profile', 'email'],
    enabled: true,
  },
  {
    id: '00000000-0000-4000-8000-0000000000a2',
    name: 'Lexigram990',
    platform: 'Web',
    clientId: 'pm_lexigram990_2c8e04',
    secret: 'pm_sk_4c1e9b07d2a85f3e6b90c7a1d4f28e5b',
    redirectUri: 'https://lexigram990.example.com/callback',
    scopes: ['profile', 'email'],
    enabled: true,
  },
  {
    id: '00000000-0000-4000-8000-0000000000a3',
    name: 'PicLingo',
    platform: 'iOS',
    clientId: 'pm_piclingo_b91d5e',
    secret: 'pm_sk_9a37e2c4b18d60f5a2e7c9d1043b6f8e',
    redirectUri: 'piclingo://callback',
    scopes: ['profile'],
    enabled: true,
  },
];

export type DemoTokenState = 'active' | 'revoked' | 'expired';

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  appIds: string[];
  /** null = the user has no token yet. `minutesLeft` is counted from server start (negative = already expired). */
  token: { code: string[]; state: DemoTokenState; minutesLeft: number } | null;
}

const LINH = [
  '🐢',
  '🍒',
  '🔔',
  '🌈',
  '🍌',
  '🚲',
  '🎁',
  '🌙',
  '🔥',
  '🍄',
  '⭐',
  '🐶',
  '💧',
  '🥕',
  '⚓',
  '🍇',
  '🎵',
  '🌻',
  '🧊',
  '🚀',
];
const AN = [
  '🐱',
  '🔥',
  '🍇',
  '🎁',
  '💧',
  '🌽',
  '🌞',
  '🥕',
  '⚡',
  '🍌',
  '🔑',
  '🌙',
  '🐢',
  '🎈',
  '🌻',
  '🍎',
  '⚓',
  '🔔',
  '🍒',
  '🌈',
];
const HOA = [
  '🎵',
  '🍋',
  '🌵',
  '⭐',
  '🚲',
  '🍄',
  '🐱',
  '🔥',
  '🍇',
  '🎁',
  '💧',
  '🌽',
  '🌞',
  '🥕',
  '⚡',
  '🍌',
  '🐶',
  '🧊',
  '🍉',
  '🚀',
];
const QUANG = [
  '🍎',
  '🍌',
  '🍇',
  '🍉',
  '🍒',
  '🍋',
  '🥕',
  '🌽',
  '🍄',
  '🌵',
  '🌻',
  '🌙',
  '⭐',
  '🌞',
  '💧',
  '🧊',
  '🔥',
  '🌈',
  '⚡',
  '🎈',
];

export const DEMO_USERS: DemoUser[] = [
  {
    id: '00000000-0000-4000-8000-0000000000b1',
    name: 'Linh Tran',
    email: 'linh.tran@example.com',
    appIds: ['00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a3'],
    token: { code: LINH, state: 'active', minutesLeft: 42 },
  },
  {
    id: '00000000-0000-4000-8000-0000000000b2',
    name: 'Minh Nguyen',
    email: 'minh.n@example.com',
    appIds: ['00000000-0000-4000-8000-0000000000a1'],
    token: null,
  },
  {
    id: '00000000-0000-4000-8000-0000000000b3',
    name: 'An Pham',
    email: 'an.pham@example.com',
    appIds: ['00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a3'],
    token: { code: AN, state: 'active', minutesLeft: 8 },
  },
  {
    id: '00000000-0000-4000-8000-0000000000b4',
    name: 'Hoa Le',
    email: 'hoa.le@example.com',
    appIds: ['00000000-0000-4000-8000-0000000000a3'],
    token: { code: HOA, state: 'revoked', minutesLeft: 30 },
  },
  {
    id: '00000000-0000-4000-8000-0000000000b5',
    name: 'Quang Vo',
    email: 'quang.vo@example.com',
    appIds: ['00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a2'],
    token: { code: QUANG, state: 'expired', minutesLeft: -90 },
  },
];

export interface DemoIp {
  ip: string;
  state: IpState;
  fails: number;
  minutesAgo: number | null;
  apps: string[];
  /** Minutes until a temporary block ends. */
  blockedMinutes?: number;
  note?: string;
}

export const DEMO_IPS: DemoIp[] = [
  {
    ip: '192.0.2.188',
    state: 'temp',
    fails: 9,
    minutesAgo: 3,
    apps: ['Dicto.', 'Lexigram990'],
    blockedMinutes: 11,
  },
  {
    ip: '198.51.100.7',
    state: 'perm',
    fails: 12,
    minutesAgo: 40,
    apps: ['PicLingo'],
  },
  {
    ip: '203.0.113.45',
    state: 'watch',
    fails: 2,
    minutesAgo: 8,
    apps: ['Lexigram990'],
  },
  {
    ip: '203.0.113.10',
    state: 'trusted',
    fails: 0,
    minutesAgo: null,
    apps: [],
    note: 'Office',
  },
  {
    ip: '198.51.100.23',
    state: 'trusted',
    fails: 0,
    minutesAgo: null,
    apps: [],
    note: 'Home network',
  },
];

export const DEMO_SENT_LOG = [
  {
    userId: '00000000-0000-4000-8000-0000000000b1',
    email: 'linh.tran@example.com',
    channel: 'email' as const,
    minutesAgo: 18,
    lifetimeMinutes: 60,
    masked: `${LINH.slice(0, 3).join('')} •••`,
  },
  {
    userId: '00000000-0000-4000-8000-0000000000b3',
    email: 'an.pham@example.com',
    channel: 'inapp' as const,
    minutesAgo: 52,
    lifetimeMinutes: 60,
    masked: `${AN.slice(0, 3).join('')} •••`,
  },
];
