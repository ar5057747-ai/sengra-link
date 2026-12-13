import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import React from 'react';
import { PLATFORM_META, sanitizeLinkUrl } from '../lib/defaults';
import { BioLink } from '../types';
import { BrandIcon } from './BrandIcons';

interface LinkCardProps {
  link: BioLink;
  index: number;
}

export const LinkCard: React.FC<LinkCardProps> = ({ link, index }) => {
  const meta = PLATFORM_META[link.platform] || PLATFORM_META.custom;
  const safeUrl = sanitizeLinkUrl(link.url) || '#';

  return (
    <motion.a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.32,
        delay: Math.min(index * 0.045, 0.3),
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`group glass-card-interactive relative flex items-center justify-between gap-4 rounded-2xl p-4 sm:px-5 sm:py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07050c] ${meta.accentGlow}`}
    >
      {/* Subtle hover shimmer overlay */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-r from-violet-500/[0.06] via-transparent to-purple-500/[0.06] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
      />

      <div className="relative flex min-w-0 items-center gap-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-transform duration-150 group-hover:scale-105 ${meta.iconBg}`}
        >
          <BrandIcon platform={link.platform} className="h-5 w-5" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h2 className="truncate font-display text-base sm:text-[17px] font-semibold tracking-tight text-white group-hover:text-violet-100 transition-colors">
              {link.title}
            </h2>
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-[13px] text-zinc-400">
            <span className="text-zinc-300/90 font-medium">{meta.label}</span>
            {link.followerCount && (
              <>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="font-mono tabular-nums text-violet-300/95">
                  {link.followerCount}
                </span>
              </>
            )}
            {link.subtitle && (
              <>
                <span aria-hidden="true" className="hidden sm:inline text-zinc-600">
                  ·
                </span>
                <span className="hidden sm:inline truncate max-w-[240px] text-zinc-400">
                  {link.subtitle}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-zinc-400 transition-all duration-150 group-hover:border-violet-400/40 group-hover:bg-violet-500/15 group-hover:text-white">
        <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
    </motion.a>
  );
};
