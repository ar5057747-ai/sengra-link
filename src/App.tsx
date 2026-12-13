import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { Check, Copy, QrCode, Settings2, Share2 } from 'lucide-react';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LinkCard } from './components/LinkCard';
import { QrCodeModal } from './components/QrCodeModal';
import {
  BACKDROP_3D_PATH,
  DEFAULT_AVATAR_PATH,
  DEFAULT_LINKS,
  DEFAULT_PROFILE,
} from './lib/defaults';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import { BioLink, LinkCategory, ProfileData } from './types';

type FilterTab = 'all' | LinkCategory;

function SengraLinksApp() {
  const [profile, setProfile] = useState<ProfileData>(DEFAULT_PROFILE);
  const [links, setLinks] = useState<BioLink[]>(DEFAULT_LINKS);
  const [hasSavedProfile, setHasSavedProfile] = useState(false);
  const [hasSavedLinks, setHasSavedLinks] = useState(false);
  const [loading, setLoading] = useState(true);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [filter, setFilter] = useState<FilterTab>('all');
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [profile.avatarUrl]);

  const profileUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://sengra.links';
    return `${window.location.origin}${window.location.pathname}`;
  }, []);

  // Auth listener & admin check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      if (nextUser.email === BOOTSTRAP_ADMIN_EMAIL && nextUser.emailVerified) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminDoc.exists() && nextUser.emailVerified);
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Fetch public profile & links (or all links if signed-in admin)
  const loadData = useCallback(async () => {
    try {
      const profileSnap = await getDoc(doc(db, 'profiles', 'sengra'));
      if (profileSnap.exists()) {
        const d = profileSnap.data();
        setProfile({
          displayName: String(d.displayName || DEFAULT_PROFILE.displayName),
          username: String(d.username || DEFAULT_PROFILE.username),
          tagline: String(d.tagline || ''),
          bio: String(d.bio || ''),
          avatarUrl: String(d.avatarUrl || DEFAULT_AVATAR_PATH),
          ownerId: String(d.ownerId || ''),
        });
        setHasSavedProfile(true);
      } else {
        setProfile(DEFAULT_PROFILE);
        setHasSavedProfile(false);
      }

      const linksQuery = isAdmin
        ? query(collection(db, 'links'), orderBy('order', 'asc'), limit(50))
        : query(collection(db, 'links'), where('isActive', '==', true), limit(50));

      const linksSnap = await getDocs(linksQuery);
      if (!linksSnap.empty) {
        const loaded: BioLink[] = linksSnap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title || ''),
            url: String(d.url || ''),
            platform: d.platform || 'custom',
            category: d.category || 'custom',
            subtitle: String(d.subtitle || ''),
            followerCount: String(d.followerCount || ''),
            order: typeof d.order === 'number' ? d.order : 0,
            isActive: Boolean(d.isActive),
            ownerId: String(d.ownerId || ''),
          };
        });
        loaded.sort((a, b) => a.order - b.order);
        setLinks(loaded);
        setHasSavedLinks(true);
      } else {
        setLinks(DEFAULT_LINKS);
        setHasSavedLinks(false);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'profiles/sengra');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady) {
      loadData();
    }
  }, [authReady, loadData]);

  // Dynamic SEO title, canonical URL & Schema.org JSON-LD sync
  useEffect(() => {
    document.title = `${profile.displayName} (${profile.username}) – Sengra links`;
    const jsonLdEl = document.getElementById('sengra-jsonld');
    if (jsonLdEl) {
      jsonLdEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        name: `${profile.displayName} – Sengra links`,
        url: profileUrl,
        description: profile.bio,
        mainEntity: {
          '@type': 'Person',
          name: profile.displayName,
          alternateName: profile.username,
          description: profile.bio,
          sameAs: links.filter((l) => l.isActive).map((l) => l.url),
        },
      });
    }
  }, [profile, links, profileUrl]);

  const handleCopyProfileLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = profileUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in failed. Please try again.';
      setAuthError(msg);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const visiblePublicLinks = useMemo(() => {
    const activeOnly = links.filter((l) => l.isActive);
    if (filter === 'all') return activeOnly;
    return activeOnly.filter((l) => l.category === filter);
  }, [links, filter]);

  const filterTabs: { id: FilterTab; label: string }[] = [
    { id: 'all', label: 'All Links' },
    { id: 'social', label: 'Social' },
    { id: 'gaming', label: 'Gaming' },
    { id: 'website', label: 'Website' },
    { id: 'custom', label: 'Community' },
  ];

  return (
    <div className="sengra-3d-stage relative min-h-screen flex flex-col">
      {/* 3D Sculptural Dark-Purple Atmospheric Layer */}
      {!backdropFailed && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            src={BACKDROP_3D_PATH}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="h-full w-full object-cover opacity-[0.28] mix-blend-screen scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#06050a]/70 via-[#07050c]/60 to-[#06050a]/95" />
        </div>
      )}

      {/* Subtle 3D Radial Light Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-[-14rem] z-0 h-[34rem] w-[54rem] -translate-x-1/2 rounded-full bg-violet-700/20 blur-[140px]"
      />

      {/* 3-Zone Top Navigation Bar */}
      <header className="relative z-20 mx-auto w-full max-w-5xl px-4 sm:px-6 pt-5 pb-3">
        <div className="glass-surface flex items-center justify-between gap-8 rounded-2xl px-5 py-3">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Sengra links
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
            <a
              href="#links-directory"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Links
            </a>
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              QR Share
            </button>
            <button
              type="button"
              onClick={handleCopyProfileLink}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? 'Link Copied' : 'Copy URL'}
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-violet-400/30 bg-violet-600/20 hover:bg-violet-600/35 px-4 py-2 text-xs sm:text-sm font-medium text-violet-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Settings2 className="h-4 w-4 text-violet-300" />
              Admin
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="top"
        className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 py-6 sm:py-10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
          {/* Left Identity & QR Column */}
          <motion.aside
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 lg:sticky lg:top-8 space-y-5"
          >
            <section className="glass-surface rounded-3xl p-6 sm:p-8 text-center lg:text-left">
              <div className="flex flex-col items-center lg:items-start">
                {/* Circular Profile Frame */}
                <div className="relative h-28 w-28 sm:h-32 sm:w-32 rounded-full p-1 bg-gradient-to-br from-violet-400/70 via-purple-600/40 to-transparent avatar-halo">
                  {!avatarFailed ? (
                    <img
                      src={profile.avatarUrl || DEFAULT_AVATAR_PATH}
                      alt={`${profile.displayName} profile portrait`}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="h-full w-full rounded-full object-cover bg-[#130d21]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-violet-900 to-[#110a1f] font-display text-3xl font-bold text-violet-200">
                      {profile.displayName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Name, Username & Bio */}
                <div className="mt-5 w-full">
                  <h1 className="font-display text-3xl sm:text-[34px] font-bold tracking-tight text-white [text-wrap:balance]">
                    {profile.displayName}
                  </h1>
                  <p className="mt-1 font-mono text-sm text-violet-300/95">
                    {profile.username}
                  </p>
                  {profile.tagline && (
                    <p className="mt-2.5 text-xs sm:text-sm font-medium text-zinc-300">
                      {profile.tagline}
                    </p>
                  )}
                  {profile.bio && (
                    <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-zinc-300/90 max-w-md mx-auto lg:mx-0">
                      {profile.bio}
                    </p>
                  )}
                </div>

                {/* Primary Profile Actions: Copy Link & QR Code */}
                <div className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-3 w-full">
                  <button
                    type="button"
                    onClick={handleCopyProfileLink}
                    className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shadow-[0_10px_26px_-8px_rgba(124,58,237,0.75)]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4" />
                        Copied Link
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy Profile Link
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setQrOpen(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] hover:bg-white/[0.11] px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors whitespace-nowrap"
                  >
                    <QrCode className="h-4 w-4 text-violet-300" />
                    QR Code
                  </button>
                </div>
              </div>
            </section>

            {/* Desktop Integrated QR Share Card */}
            <section className="hidden lg:flex glass-surface items-center justify-between gap-4 rounded-2xl p-5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-white font-display">
                  <Share2 className="h-4 w-4 text-violet-300" />
                  Scan to open on mobile
                </div>
                <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                  Instant QR code for {profile.displayName}. Click the code to download PNG.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                aria-label="Open full QR code sharing dialog"
                className="shrink-0 rounded-xl bg-white p-2 transition-transform duration-150 hover:scale-105 shadow-[0_0_24px_-8px_rgba(139,92,246,0.5)]"
              >
                <QRCodeSVG
                  value={profileUrl}
                  size={74}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#11091f"
                />
              </button>
            </section>
          </motion.aside>

          {/* Right Links Stream Column */}
          <section id="links-directory" className="lg:col-span-7 space-y-5">
            {/* Segmented Category Filter Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Filter links by category"
                className="inline-flex max-w-full overflow-x-auto items-center gap-1 rounded-xl border border-white/[0.08] bg-black/35 p-1 backdrop-blur-md"
              >
                {filterTabs.map((tab) => {
                  const active = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => setFilter(tab.id)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-violet-600 text-white shadow-sm'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs font-mono tabular-nums text-zinc-400">
                {visiblePublicLinks.length}{' '}
                {visiblePublicLinks.length === 1 ? 'channel' : 'channels'}
              </span>
            </div>

            {/* Links List */}
            {loading ? (
              <div className="space-y-3.5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-[78px] rounded-2xl border border-white/[0.07] bg-white/[0.03] animate-pulse"
                  />
                ))}
              </div>
            ) : visiblePublicLinks.length === 0 ? (
              <div className="glass-surface rounded-2xl p-10 text-center">
                <p className="text-sm text-zinc-300">
                  No links found in this category.
                </p>
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="mt-4 inline-flex items-center rounded-xl border border-white/15 bg-white/[0.05] hover:bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors"
                >
                  Show All Links
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {visiblePublicLinks.map((link, idx) => (
                  <LinkCard key={link.id} link={link} index={idx} />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="relative z-10 mx-auto w-full max-w-5xl px-4 sm:px-6 py-7 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
        <span>
          © {new Date().getFullYear()} Sengra links · All rights reserved
        </span>
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="hover:text-zinc-200 transition-colors"
          >
            QR Code
          </button>
          <button
            type="button"
            onClick={handleCopyProfileLink}
            className="hover:text-zinc-200 transition-colors"
          >
            {copied ? 'Copied' : 'Share Profile'}
          </button>
          <button
            type="button"
            onClick={() => setAdminOpen(true)}
            className="hover:text-zinc-200 transition-colors"
          >
            Admin Dashboard
          </button>
        </div>
      </footer>

      {/* QR Code Share Dialog */}
      <QrCodeModal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        profileUrl={profileUrl}
        displayName={profile.displayName}
        username={profile.username}
        copied={copied}
        onCopyLink={handleCopyProfileLink}
      />

      {/* Admin Dashboard Modal */}
      <AdminDashboard
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        user={user}
        isAdmin={isAdmin}
        authReady={authReady}
        authError={authError}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        profile={profile}
        links={links}
        hasSavedProfile={hasSavedProfile}
        hasSavedLinks={hasSavedLinks}
        onDataChanged={loadData}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SengraLinksApp />
    </ErrorBoundary>
  );
}
