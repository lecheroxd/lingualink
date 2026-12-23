/**
 * Display helpers shared by several pages.
 */
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export const CEFR_LEVELS = [
  { value: 'A1', label: 'A1 - Beginner' },
  { value: 'A2', label: 'A2 - Elementary' },
  { value: 'B1', label: 'B1 - Intermediate' },
  { value: 'B2', label: 'B2 - Upper intermediate' },
  { value: 'C1', label: 'C1 - Advanced' },
  { value: 'C2', label: 'C2 - Proficient' },
];

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or advertising' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'fake_profile', label: 'Fake profile' },
  { value: 'other', label: 'Other' },
];

export const MATCH_LABELS = {
  mutual: { text: 'Perfect exchange', color: 'green' },
  can_teach_you: { text: 'Can teach you', color: 'blue' },
  wants_your_language: { text: 'Learns your language', color: 'purple' },
};

/** SQLite stores UTC times as "YYYY-MM-DD HH:MM:SS"; convert to local dayjs. */
export function parseServerDate(value) {
  return value ? dayjs(`${value.replace(' ', 'T')}Z`) : null;
}

export function formatDate(value) {
  const date = parseServerDate(value);
  return date ? date.format('D MMM YYYY') : '-';
}

export function formatDateTime(value) {
  const date = parseServerDate(value);
  return date ? date.format('D MMM YYYY, HH:mm') : '-';
}

export function fromNow(value) {
  const date = parseServerDate(value);
  return date ? date.fromNow() : '';
}

export function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
}

const AVATAR_COLORS = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#db2777', '#7c3aed', '#2563eb'];
export function avatarColor(id = 0) {
  return AVATAR_COLORS[id % AVATAR_COLORS.length];
}
