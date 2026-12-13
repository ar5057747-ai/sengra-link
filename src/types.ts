export type PlatformId =
  | 'youtube'
  | 'instagram'
  | 'facebook'
  | 'whatsapp'
  | 'telegram'
  | 'website'
  | 'gaming'
  | 'x'
  | 'tiktok'
  | 'discord'
  | 'github'
  | 'linkedin'
  | 'spotify'
  | 'twitch'
  | 'custom';

export type LinkCategory = 'social' | 'gaming' | 'website' | 'custom';

export interface ProfileData {
  displayName: string;
  username: string;
  bio: string;
  tagline: string;
  avatarUrl: string;
  ownerId: string;
}

export interface BioLink {
  id: string;
  title: string;
  url: string;
  platform: PlatformId;
  category: LinkCategory;
  subtitle: string;
  followerCount: string;
  order: number;
  isActive: boolean;
  ownerId: string;
}

// Validation boundaries synchronized with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 80,
  USERNAME_MIN: 2,
  USERNAME_MAX: 40,
  USERNAME_REGEX: /^@?[a-zA-Z0-9_.]+$/,
  BIO_MAX: 280,
  TAGLINE_MAX: 100,
  AVATAR_URL_MAX: 85000,
  LINK_TITLE_MIN: 1,
  LINK_TITLE_MAX: 80,
  LINK_URL_MAX: 500,
  LINK_URL_REGEX: /^(https?:\/\/|mailto:|tel:).+$/,
  SUBTITLE_MAX: 120,
  FOLLOWER_COUNT_MAX: 40,
  ORDER_MIN: 0,
  ORDER_MAX: 1000,
} as const;
