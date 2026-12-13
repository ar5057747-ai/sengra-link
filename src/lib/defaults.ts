import { BioLink, LinkCategory, PlatformId, ProfileData, VALIDATION_LIMITS } from '../types';

export const DEFAULT_AVATAR_PATH = '/src/assets/images/sengra_profile_avatar_1797127832226.jpg';
export const BACKDROP_3D_PATH = '/src/assets/images/sengra_3d_backdrop_1797127832319.jpg';

export interface PlatformMeta {
  id: PlatformId;
  label: string;
  defaultCategory: LinkCategory;
  placeholderUrl: string;
  accentGlow: string;
  iconBg: string;
  supportsFollowers: boolean;
}

export const PLATFORM_META: Record<PlatformId, PlatformMeta> = {
  youtube: {
    id: 'youtube',
    label: 'YouTube',
    defaultCategory: 'social',
    placeholderUrl: 'https://www.youtube.com/@sengra',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(239,68,68,0.45)]',
    iconBg: 'bg-[#FF0000]/15 text-[#FF4D4D] border-[#FF0000]/30',
    supportsFollowers: true,
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    defaultCategory: 'social',
    placeholderUrl: 'https://www.instagram.com/sengra',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(236,72,153,0.45)]',
    iconBg: 'bg-pink-500/15 text-pink-400 border-pink-500/30',
    supportsFollowers: true,
  },
  facebook: {
    id: 'facebook',
    label: 'Facebook',
    defaultCategory: 'social',
    placeholderUrl: 'https://www.facebook.com/sengra',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(59,130,246,0.45)]',
    iconBg: 'bg-[#1877F2]/15 text-[#60A5FA] border-[#1877F2]/35',
    supportsFollowers: true,
  },
  whatsapp: {
    id: 'whatsapp',
    label: 'WhatsApp',
    defaultCategory: 'social',
    placeholderUrl: 'https://wa.me/15550192834',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(34,197,94,0.4)]',
    iconBg: 'bg-[#25D366]/15 text-[#4ADE80] border-[#25D366]/30',
    supportsFollowers: true,
  },
  telegram: {
    id: 'telegram',
    label: 'Telegram',
    defaultCategory: 'social',
    placeholderUrl: 'https://t.me/sengra',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(56,189,248,0.45)]',
    iconBg: 'bg-[#26A5E4]/15 text-[#38BDF8] border-[#26A5E4]/35',
    supportsFollowers: true,
  },
  website: {
    id: 'website',
    label: 'Personal Website',
    defaultCategory: 'website',
    placeholderUrl: 'https://sengra.dev',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(167,139,250,0.45)]',
    iconBg: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    supportsFollowers: false,
  },
  gaming: {
    id: 'gaming',
    label: 'Gaming Channel',
    defaultCategory: 'gaming',
    placeholderUrl: 'https://www.youtube.com/@sengragaming',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(168,85,247,0.5)]',
    iconBg: 'bg-purple-500/20 text-purple-300 border-purple-400/35',
    supportsFollowers: true,
  },
  x: {
    id: 'x',
    label: 'X (Twitter)',
    defaultCategory: 'social',
    placeholderUrl: 'https://x.com/sengra',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(226,232,240,0.28)]',
    iconBg: 'bg-white/10 text-zinc-100 border-white/20',
    supportsFollowers: true,
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    defaultCategory: 'social',
    placeholderUrl: 'https://www.tiktok.com/@sengra',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(244,63,94,0.4)]',
    iconBg: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    supportsFollowers: true,
  },
  discord: {
    id: 'discord',
    label: 'Discord',
    defaultCategory: 'gaming',
    placeholderUrl: 'https://discord.gg/sengra',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(99,102,241,0.45)]',
    iconBg: 'bg-[#5865F2]/20 text-[#818CF8] border-[#5865F2]/35',
    supportsFollowers: true,
  },
  github: {
    id: 'github',
    label: 'GitHub',
    defaultCategory: 'website',
    placeholderUrl: 'https://github.com/sengra',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(226,232,240,0.28)]',
    iconBg: 'bg-white/10 text-zinc-200 border-white/20',
    supportsFollowers: true,
  },
  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn',
    defaultCategory: 'social',
    placeholderUrl: 'https://www.linkedin.com/in/sengra',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(14,165,233,0.4)]',
    iconBg: 'bg-[#0A66C2]/20 text-sky-300 border-[#0A66C2]/35',
    supportsFollowers: true,
  },
  spotify: {
    id: 'spotify',
    label: 'Spotify',
    defaultCategory: 'custom',
    placeholderUrl: 'https://open.spotify.com',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(30,215,96,0.4)]',
    iconBg: 'bg-[#1DB954]/15 text-[#4ADE80] border-[#1DB954]/30',
    supportsFollowers: true,
  },
  twitch: {
    id: 'twitch',
    label: 'Twitch',
    defaultCategory: 'gaming',
    placeholderUrl: 'https://www.twitch.tv/sengra',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(145,70,255,0.45)]',
    iconBg: 'bg-[#9146FF]/20 text-purple-300 border-[#9146FF]/35',
    supportsFollowers: true,
  },
  custom: {
    id: 'custom',
    label: 'Custom Link',
    defaultCategory: 'custom',
    placeholderUrl: 'https://example.com',
    accentGlow: 'group-hover:shadow-[0_0_24px_-6px_rgba(167,139,250,0.4)]',
    iconBg: 'bg-violet-500/15 text-violet-200 border-violet-400/30',
    supportsFollowers: false,
  },
};

export const DEFAULT_PROFILE: ProfileData = {
  displayName: 'Sengra',
  username: '@sengra',
  tagline: 'Digital Creator · Gaming & Web Architecture',
  bio: 'Sharing high-craft tech deep dives, live gaming highlights, creative builds, and community channels across the web.',
  avatarUrl: DEFAULT_AVATAR_PATH,
  ownerId: 'default',
};

export const DEFAULT_LINKS: BioLink[] = [
  {
    id: 'link-youtube',
    title: 'YouTube',
    url: 'https://www.youtube.com',
    platform: 'youtube',
    category: 'social',
    subtitle: 'Weekly tech reviews & studio breakdowns',
    followerCount: '142K subscribers',
    order: 0,
    isActive: true,
    ownerId: 'default',
  },
  {
    id: 'link-instagram',
    title: 'Instagram',
    url: 'https://www.instagram.com',
    platform: 'instagram',
    category: 'social',
    subtitle: 'Behind-the-scenes setup & daily reels',
    followerCount: '86.4K followers',
    order: 1,
    isActive: true,
    ownerId: 'default',
  },
  {
    id: 'link-facebook',
    title: 'Facebook',
    url: 'https://www.facebook.com',
    platform: 'facebook',
    category: 'social',
    subtitle: 'Official creator page & event updates',
    followerCount: '45.2K followers',
    order: 2,
    isActive: true,
    ownerId: 'default',
  },
  {
    id: 'link-whatsapp',
    title: 'WhatsApp',
    url: 'https://www.whatsapp.com',
    platform: 'whatsapp',
    category: 'social',
    subtitle: 'Direct broadcast channel & updates',
    followerCount: '12.8K members',
    order: 3,
    isActive: true,
    ownerId: 'default',
  },
  {
    id: 'link-telegram',
    title: 'Telegram',
    url: 'https://telegram.org',
    platform: 'telegram',
    category: 'social',
    subtitle: 'Community chat, drops & wallpaper packs',
    followerCount: '32.8K members',
    order: 4,
    isActive: true,
    ownerId: 'default',
  },
  {
    id: 'link-website',
    title: 'My Personal Website',
    url: 'https://sengra.dev',
    platform: 'website',
    category: 'website',
    subtitle: 'Portfolio, gear list & sponsorship inquiries',
    followerCount: '',
    order: 5,
    isActive: true,
    ownerId: 'default',
  },
  {
    id: 'link-gaming',
    title: 'Gaming Channel',
    url: 'https://www.youtube.com/gaming',
    platform: 'gaming',
    category: 'gaming',
    subtitle: 'Competitive FPS streams & tournament VODs',
    followerCount: '98.5K subscribers',
    order: 6,
    isActive: true,
    ownerId: 'default',
  },
  {
    id: 'link-discord',
    title: 'Discord Community Server',
    url: 'https://discord.com',
    platform: 'discord',
    category: 'custom',
    subtitle: 'Join squad nights, live Q&A & creator lounge',
    followerCount: '18.4K members',
    order: 7,
    isActive: true,
    ownerId: 'default',
  },
];

export function sanitizeLinkUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (VALIDATION_LIMITS.LINK_URL_REGEX.test(trimmed)) {
    return trimmed.slice(0, VALIDATION_LIMITS.LINK_URL_MAX);
  }
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)) {
    return `https://${trimmed}`.slice(0, VALIDATION_LIMITS.LINK_URL_MAX);
  }
  return '';
}

export function isValidAvatarInput(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > VALIDATION_LIMITS.AVATAR_URL_MAX) return false;
  return /^(https?:\/\/|\/src\/assets\/images\/|data:image\/(jpeg|jpg|png|webp);base64,).+$/.test(
    trimmed
  );
}

/**
 * Resizes and center-crops an uploaded image file to a crisp 240x240 JPEG
 * strictly under 65KB so it stores reliably and fast inside Firestore.
 */
export async function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format. Please choose PNG, JPG, or WebP.'));
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression is unavailable in this browser.'));
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        let quality = 0.86;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 70000 && quality > 0.4) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        if (dataUrl.length > VALIDATION_LIMITS.AVATAR_URL_MAX) {
          reject(new Error('Image is still too large after compression. Choose a smaller photo.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
