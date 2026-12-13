// Messages between extension contexts. The service worker is the only receiver of
// chrome.runtime messages and the only owner of storage and the API key.
import type { InnertubeConfig, NiReason, VideoMeta } from './youtube';

export const DEFAULT_LANGS = ['en'];

/** Offered on the options page, as lower-case BCP 47 codes. */
export const LANGS = (
  'ar bg bn ca cs da de el en es fa fi fil fr he hi hr hu id it ja ko ms nb nl pl pt pt-br ro ru ' +
  'sk sr sv th tr uk ur vi zh-hans zh-hant'
).split(' ');

/** 0 means off. Steps follow YouTube's rounded dates, so finer values would behave the same. */
export const MAX_AGE_OPTIONS: { label: string; days: number }[] = [
  { label: 'Off', days: 0 },
  { label: '1 day', days: 1 },
  { label: '1 week', days: 7 },
  { label: '1 month', days: 30 },
  { label: '3 months', days: 90 },
  { label: '6 months', days: 180 },
  { label: '1 year', days: 365 },
  { label: '2 years', days: 730 },
];

export const DEFAULT_MAX_AGE_DAYS = 0;

/** youtube.com localStorage key: content.ts mirrors the cut-off there for page.ts to read. */
export const AGE_KEY = 'yts:maxAgeDays';

/** A cut-off in whole days, 0 for off. Anything unreadable is the default. */
export function parseMaxAgeDays(raw: unknown): number {
  if (raw === '' || raw === null || raw === undefined) return DEFAULT_MAX_AGE_DAYS;
  const days = Number(raw);
  return Number.isFinite(days) && days >= 0 ? days : DEFAULT_MAX_AGE_DAYS;
}

export const DEFAULT_HIDE_PROMOS = false;

/** youtube.com localStorage key: content.ts mirrors the promo toggle there, '1' for on. */
export const PROMOS_KEY = 'yts:hidePromos';

export const DEFAULT_HIDE_COLLECTIONS = false;

/** A feed toggle applied by CSS alone, so not mirrored to localStorage either. */
export const DEFAULT_HIDE_PLAYABLES = false;

/** CSS alone too, so not mirrored to localStorage. */
export const DEFAULT_HIDE_MOVIES = false;

/** CSS alone too, so not mirrored to localStorage. */
export const DEFAULT_HIDE_SURVEYS = false;

/** youtube.com localStorage key: content.ts mirrors the collections toggle there, '1' for on. */
export const COLLECTIONS_KEY = 'yts:hideCollections';

/** Applied by CSS alone, so unlike the feed toggles it isn't mirrored to localStorage. */
export const DEFAULT_HIDE_COMMENTS = false;

/** CSS alone as well, so not mirrored either. */
export const DEFAULT_HIDE_RELATED = false;

/** The watch page speed button's fast rate. YouTube's own steps, so the player keeps them. */
export const SPEED_OPTIONS = [1.25, 1.5, 1.75, 2];

export const DEFAULT_SPEED = 1.5;

/** A fast rate the options offer. Anything else is the default. */
export function parseSpeed(raw: unknown): number {
  const speed = Number(raw);
  return SPEED_OPTIONS.includes(speed) ? speed : DEFAULT_SPEED;
}

/** The speed button's next rate: normal goes fast, anything else back to normal. */
export const toggledRate = (current: number, fast: number): number => (current === 1 ? fast : 1);

/**
 * `consent`: the user agreed to send transcripts to Anthropic, as Web Store policy requires.
 * `speed`: the fast rate of the watch page speed button.
 */
export type Settings = {
  apiKey: string;
  consent: boolean;
  langs: string[];
  maxAgeDays: number;
  hidePromos: boolean;
  hideCollections: boolean;
  hidePlayables: boolean;
  hideMovies: boolean;
  hideSurveys: boolean;
  hideComments: boolean;
  hideRelated: boolean;
  speed: number;
};

/** What extension pages see of the settings: never the key itself. */
export type SettingsView = {
  hasKey: boolean;
  keyHint: string;
  consent: boolean;
  langs: string[];
  maxAgeDays: number;
  hidePromos: boolean;
  hideCollections: boolean;
  hidePlayables: boolean;
  hideMovies: boolean;
  hideSurveys: boolean;
  hideComments: boolean;
  hideRelated: boolean;
  speed: number;
};

/** Why nothing can be sent to Anthropic yet, or null when a summary can go ahead. */
export function summaryBlocker({ apiKey, consent }: Pick<Settings, 'apiKey' | 'consent'>) {
  if (!apiKey) return 'No API key. Add one in the extension options.';
  if (!consent) return 'Agree to send transcripts to Anthropic in the extension options.';
  return null;
}

export type Summary = {
  title: string;
  channel: string;
  summary: string;
  transcript: string;
  at: number;
};

export type Outcome = { ok: true } | { ok: false; error: string };

export type SummaryResult =
  { ok: true; entry: Summary; warning?: string } | { ok: false; error: string };

type Api = {
  'settings/get': { req: object; res: SettingsView };
  'settings/save': {
    req: { apiKey?: string; consent: boolean; langs: string[]; maxAgeDays: number };
    res: SettingsView;
  };
  'key/test': { req: { apiKey?: string }; res: Outcome };
  // From the options page in its own tab: hand the settings to a YouTube tab's drawer.
  'settings/drawer': { req: object; res: Outcome };
  // Open to content scripts: says whether a key is saved and consent given, nothing more.
  'key/status': { req: object; res: { ready: boolean } };
  // Saved on its own as the box is ticked, so open tabs apply it at once.
  'promos/save': { req: { hidePromos: boolean }; res: SettingsView };
  'collections/save': { req: { hideCollections: boolean }; res: SettingsView };
  'playables/save': { req: { hidePlayables: boolean }; res: SettingsView };
  'movies/save': { req: { hideMovies: boolean }; res: SettingsView };
  'surveys/save': { req: { hideSurveys: boolean }; res: SettingsView };
  'comments/save': { req: { hideComments: boolean }; res: SettingsView };
  'related/save': { req: { hideRelated: boolean }; res: SettingsView };
  // Saved on its own as it's picked, and handed to open tabs for the button's label.
  'speed/save': { req: { speed: number }; res: SettingsView };
  // Open to content scripts: the speed button's fast rate.
  'speed/get': { req: object; res: { speed: number } };
  // Open to content scripts: the feed filters and the watch page toggles, which are not private.
  'filter/get': {
    req: object;
    res: {
      maxAgeDays: number;
      hidePromos: boolean;
      hideCollections: boolean;
      hidePlayables: boolean;
      hideMovies: boolean;
      hideSurveys: boolean;
      hideComments: boolean;
      hideRelated: boolean;
    };
  };
  'summary/get': { req: { id: string }; res: Summary | null };
  // Open to content scripts: which videos have a cached summary, to hide them from feeds.
  'summary/ids': { req: object; res: { ids: string[] } };
  'summary/create': {
    req: { id: string; title: string; channel: string; transcript: string };
    res: SummaryResult;
  };
  'summary/cancel': { req: { id: string }; res: Outcome };
  'rejected/add': { req: VideoMeta; res: Outcome };
  // Open to content scripts: which videos you marked Watched, Don't like or Not interested, to hide them.
  'rejected/ids': { req: object; res: { ids: string[] } };
};

export type MessageType = keyof Api;
export type Message = { [K in MessageType]: { type: K } & Api[K]['req'] }[MessageType];
export type Reply<K extends MessageType> = Api[K]['res'];

/** Settings and key messages are only accepted from the extension's own pages. */
export const PRIVILEGED: readonly MessageType[] = [
  'settings/get',
  'settings/save',
  'key/test',
  'settings/drawer',
  'promos/save',
  'collections/save',
  'playables/save',
  'movies/save',
  'surveys/save',
  'comments/save',
  'related/save',
  'speed/save',
];

/** From the service worker to a content script. */
export type TabMessage =
  | { type: 'settings/open' }
  | { type: 'filter/set'; maxAgeDays: number }
  | { type: 'promos/set'; hidePromos: boolean }
  | { type: 'collections/set'; hideCollections: boolean }
  | { type: 'playables/set'; hidePlayables: boolean }
  | { type: 'movies/set'; hideMovies: boolean }
  | { type: 'surveys/set'; hideSurveys: boolean }
  | { type: 'comments/set'; hideComments: boolean }
  | { type: 'related/set'; hideRelated: boolean }
  | { type: 'speed/set'; speed: number };

export function send<K extends MessageType>(type: K, req: Api[K]['req']): Promise<Reply<K>> {
  // A reloaded extension leaves the scripts already in open tabs without chrome.runtime.
  if (!chrome.runtime?.id) {
    return Promise.reject(new Error('The extension was reloaded. Reload this page.'));
  }
  return chrome.runtime.sendMessage({ type, ...req });
}

/** Lower-case codes, no duplicates, `en` when none. */
export function normaliseLangs(input: string[]): string[] {
  const codes = input.map((code) => code.trim().toLowerCase()).filter(Boolean);
  return codes.length ? [...new Set(codes)] : DEFAULT_LANGS;
}

// window.postMessage between page.ts (MAIN world) and content.ts (ISOLATED world). Both
// sides check the source tag and `event.source === window`. Page scripts can see these, so
// nothing private ever goes through: no key, no storage data, no feedback commands.

export const PAGE_SOURCE = 'yts-page';
export const CONTENT_SOURCE = 'yts-content';

/** A Home tile as content.ts sees it: `ni` says page.ts holds a Not interested command. */
export type TileMeta = VideoMeta & { ni: boolean };

/**
 * How the tile button's reason went. `unread`: the Not interested response never reached
 * page.ts. `missing`: it did, without the reason. `unsent`: no reason request seen in time.
 */
export type ReasonOutcome = 'sent' | 'unread' | 'missing' | 'unsent' | 'refused';

// Button labels when Not interested went but the reason didn't, by where it stopped.
const REASON_FAILED: Record<Exclude<ReasonOutcome, 'sent'>, string> = {
  unread: 'Reply unread',
  missing: 'No reason offered',
  unsent: 'Reason not sent',
  refused: 'Reason refused',
};

/**
 * A reason button's label (Watched, Don't like) for a Not interested outcome. `retry`:
 * YouTube refused Not interested itself, so the button stays for another try and the tile
 * stays.
 */
export function reasonLabel(result: {
  sent: boolean;
  status: number | null;
  reason?: ReasonOutcome;
}): { text: string; retry: boolean } {
  const { sent, status, reason } = result;
  if (!sent) return { text: 'Reload page', retry: false };
  // Checked before the reason: a refused Not interested makes the reason's outcome moot.
  if (status !== null && (status < 200 || status >= 300)) {
    return { text: `Error ${status}`, retry: true };
  }
  if (reason === 'sent') return { text: 'Done', retry: false };
  if (reason) return { text: REASON_FAILED[reason], retry: false };
  return { text: status === null ? 'Unknown' : 'No reason sent', retry: false };
}

export type PageMessage =
  | { type: 'cfg'; nonce: string; cfg: InnertubeConfig | null }
  | { type: 'nav'; pageType: string; video: VideoMeta | null }
  | { type: 'tiles'; tiles: TileMeta[] }
  // `sent: false`: nothing was dispatched. `status: null`: no feedback request seen in time.
  // `reason`: reason buttons only.
  | {
      type: 'ni-result';
      id: string;
      sent: boolean;
      status: number | null;
      reason?: ReasonOutcome;
    };

export type ContentMessage =
  | { type: 'cfg?'; nonce: string }
  // `reason`: follow Not interested with that "Tell us why" reason.
  | { type: 'ni'; id: string; reason?: NiReason }
  // Set through YouTube's player, so its own menu shows the rate.
  | { type: 'speed'; rate: number };

export function isFrom<T>(event: MessageEvent, source: string): event is MessageEvent<T> {
  return (
    event.source === window &&
    typeof event.data === 'object' &&
    event.data !== null &&
    event.data.source === source
  );
}

export function post(source: string, msg: PageMessage | ContentMessage): void {
  window.postMessage({ source, ...msg }, location.origin);
}
