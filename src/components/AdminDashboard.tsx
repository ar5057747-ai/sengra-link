import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Database,
  Edit3,
  Eye,
  EyeOff,
  GripVertical,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Reorder } from 'motion/react';
import React, { useEffect, useRef, useState } from 'react';
import {
  compressAvatarFile,
  DEFAULT_AVATAR_PATH,
  DEFAULT_LINKS,
  DEFAULT_PROFILE,
  isValidAvatarInput,
  PLATFORM_META,
  sanitizeLinkUrl,
} from '../lib/defaults';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { BioLink, LinkCategory, PlatformId, ProfileData, VALIDATION_LIMITS } from '../types';
import { BrandIcon } from './BrandIcons';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isAdmin: boolean;
  authReady: boolean;
  authError: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  profile: ProfileData;
  links: BioLink[];
  hasSavedProfile: boolean;
  hasSavedLinks: boolean;
  onDataChanged: () => Promise<void>;
}

interface LinkFormState {
  id: string | null;
  title: string;
  url: string;
  platform: PlatformId;
  category: LinkCategory;
  subtitle: string;
  followerCount: string;
  isActive: boolean;
}

const EMPTY_LINK_FORM: LinkFormState = {
  id: null,
  title: '',
  url: '',
  platform: 'custom',
  category: 'custom',
  subtitle: '',
  followerCount: '',
  isActive: true,
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  isOpen,
  onClose,
  user,
  isAdmin,
  authReady,
  authError,
  onSignIn,
  onSignOut,
  profile,
  links,
  hasSavedProfile,
  hasSavedLinks,
  onDataChanged,
}) => {
  const [activeTab, setActiveTab] = useState<'links' | 'profile'>('links');
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Profile editor state
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [tagline, setTagline] = useState(profile.tagline);
  const [bio, setBio] = useState(profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Links reorder & editor state
  const [orderedLinks, setOrderedLinks] = useState<BioLink[]>(links);
  const [orderDirty, setOrderDirty] = useState(false);
  const [editingLink, setEditingLink] = useState<LinkFormState | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setUsername(profile.username);
    setTagline(profile.tagline);
    setBio(profile.bio);
    setAvatarUrl(profile.avatarUrl);
  }, [profile]);

  useEffect(() => {
    setOrderedLinks(links);
    setOrderDirty(false);
  }, [links]);

  if (!isOpen) return null;

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    if (type === 'success') {
      window.setTimeout(() => {
        setStatusMessage((prev) => (prev?.text === text ? null : prev));
      }, 3500);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setBusy(true);
      const compressed = await compressAvatarFile(file);
      setAvatarUrl(compressed);
      showStatus('success', 'Photo cropped and ready. Click "Save Profile" to publish.');
    } catch (err) {
      showStatus('error', err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleInitializeDatabase = async () => {
    if (!user || !isAdmin) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const batch = writeBatch(db);
      if (!hasSavedProfile) {
        batch.set(doc(db, 'profiles', 'sengra'), {
          displayName: DEFAULT_PROFILE.displayName,
          username: DEFAULT_PROFILE.username,
          tagline: DEFAULT_PROFILE.tagline,
          bio: DEFAULT_PROFILE.bio,
          avatarUrl: DEFAULT_PROFILE.avatarUrl,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      if (!hasSavedLinks) {
        DEFAULT_LINKS.forEach((item, idx) => {
          batch.set(doc(db, 'links', item.id), {
            title: item.title,
            url: item.url,
            platform: item.platform,
            category: item.category,
            subtitle: item.subtitle,
            followerCount: item.followerCount,
            order: idx,
            isActive: item.isActive,
            ownerId: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      }
      await batch.commit();
      await onDataChanged();
      showStatus('success', 'Starter profile and all 8 links saved permanently to database.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'profiles/sengra');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;

    const cleanName = displayName.trim();
    const cleanUser = username.trim();
    const cleanTagline = tagline.trim();
    const cleanBio = bio.trim();
    const cleanAvatar = avatarUrl.trim();

    if (
      cleanName.length < VALIDATION_LIMITS.DISPLAY_NAME_MIN ||
      cleanName.length > VALIDATION_LIMITS.DISPLAY_NAME_MAX
    ) {
      showStatus('error', `Display name must be 1–${VALIDATION_LIMITS.DISPLAY_NAME_MAX} characters.`);
      return;
    }
    if (
      cleanUser.length < VALIDATION_LIMITS.USERNAME_MIN ||
      cleanUser.length > VALIDATION_LIMITS.USERNAME_MAX ||
      !VALIDATION_LIMITS.USERNAME_REGEX.test(cleanUser)
    ) {
      showStatus('error', 'Username may only contain @, letters, numbers, underscores, or dots.');
      return;
    }
    if (cleanBio.length > VALIDATION_LIMITS.BIO_MAX) {
      showStatus('error', `Bio cannot exceed ${VALIDATION_LIMITS.BIO_MAX} characters.`);
      return;
    }
    if (cleanTagline.length > VALIDATION_LIMITS.TAGLINE_MAX) {
      showStatus('error', `Tagline cannot exceed ${VALIDATION_LIMITS.TAGLINE_MAX} characters.`);
      return;
    }
    if (!isValidAvatarInput(cleanAvatar)) {
      showStatus('error', 'Please upload an image or provide a valid https:// image URL.');
      return;
    }

    setBusy(true);
    setStatusMessage(null);
    const profileRef = doc(db, 'profiles', 'sengra');
    try {
      if (hasSavedProfile) {
        await updateDoc(profileRef, {
          displayName: cleanName,
          username: cleanUser,
          tagline: cleanTagline,
          bio: cleanBio,
          avatarUrl: cleanAvatar,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(profileRef, {
          displayName: cleanName,
          username: cleanUser,
          tagline: cleanTagline,
          bio: cleanBio,
          avatarUrl: cleanAvatar,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await onDataChanged();
      showStatus('success', 'Profile updated and saved permanently.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'profiles/sengra');
    } finally {
      setBusy(false);
    }
  };

  const openNewLinkModal = () => {
    setEditingLink({ ...EMPTY_LINK_FORM });
  };

  const openEditLinkModal = (link: BioLink) => {
    setEditingLink({
      id: link.id,
      title: link.title,
      url: link.url,
      platform: link.platform,
      category: link.category,
      subtitle: link.subtitle,
      followerCount: link.followerCount,
      isActive: link.isActive,
    });
  };

  const handlePlatformSelect = (platform: PlatformId) => {
    if (!editingLink) return;
    const meta = PLATFORM_META[platform];
    setEditingLink({
      ...editingLink,
      platform,
      category: meta.defaultCategory,
      title: editingLink.id || editingLink.title ? editingLink.title : meta.label,
    });
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin || !editingLink) return;

    const cleanTitle = editingLink.title.trim();
    const cleanUrl = sanitizeLinkUrl(editingLink.url);
    const cleanSubtitle = editingLink.subtitle.trim();
    const cleanFollower = editingLink.followerCount.trim();

    if (
      cleanTitle.length < VALIDATION_LIMITS.LINK_TITLE_MIN ||
      cleanTitle.length > VALIDATION_LIMITS.LINK_TITLE_MAX
    ) {
      showStatus('error', `Title must be 1–${VALIDATION_LIMITS.LINK_TITLE_MAX} characters.`);
      return;
    }
    if (!cleanUrl || !VALIDATION_LIMITS.LINK_URL_REGEX.test(cleanUrl)) {
      showStatus('error', 'Please enter a valid URL starting with https://, http://, mailto:, or tel:.');
      return;
    }
    if (cleanSubtitle.length > VALIDATION_LIMITS.SUBTITLE_MAX) {
      showStatus('error', `Subtitle cannot exceed ${VALIDATION_LIMITS.SUBTITLE_MAX} characters.`);
      return;
    }
    if (cleanFollower.length > VALIDATION_LIMITS.FOLLOWER_COUNT_MAX) {
      showStatus('error', `Follower counter cannot exceed ${VALIDATION_LIMITS.FOLLOWER_COUNT_MAX} characters.`);
      return;
    }

    setBusy(true);
    setStatusMessage(null);
    try {
      if (editingLink.id && hasSavedLinks) {
        await updateDoc(doc(db, 'links', editingLink.id), {
          title: cleanTitle,
          url: cleanUrl,
          platform: editingLink.platform,
          category: editingLink.category,
          subtitle: cleanSubtitle,
          followerCount: cleanFollower,
          isActive: editingLink.isActive,
          updatedAt: serverTimestamp(),
        });
      } else {
        const newId = `link_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const nextOrder = hasSavedLinks
          ? Math.min(orderedLinks.length, VALIDATION_LIMITS.ORDER_MAX)
          : 0;
        await setDoc(doc(collection(db, 'links'), newId), {
          title: cleanTitle,
          url: cleanUrl,
          platform: editingLink.platform,
          category: editingLink.category,
          subtitle: cleanSubtitle,
          followerCount: cleanFollower,
          order: nextOrder,
          isActive: editingLink.isActive,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setEditingLink(null);
      await onDataChanged();
      showStatus('success', editingLink.id ? 'Link updated in database.' : 'New link added to database.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'links');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (link: BioLink) => {
    if (!user || !isAdmin || !hasSavedLinks) return;
    setBusy(true);
    try {
      await updateDoc(doc(db, 'links', link.id), {
        isActive: !link.isActive,
        updatedAt: serverTimestamp(),
      });
      await onDataChanged();
      showStatus('success', `${link.title} is now ${!link.isActive ? 'visible' : 'hidden'}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `links/${link.id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteLink = async (id: string) => {
    if (!user || !isAdmin || !hasSavedLinks) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'links', id));
      setConfirmDeleteId(null);
      await onDataChanged();
      showStatus('success', 'Link permanently deleted.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `links/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderedLinks.length) return;
    const copy = [...orderedLinks];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setOrderedLinks(copy);
    setOrderDirty(true);
  };

  const handleReorderDrag = (newOrder: BioLink[]) => {
    setOrderedLinks(newOrder);
    setOrderDirty(true);
  };

  const handleSaveOrder = async () => {
    if (!user || !isAdmin || !hasSavedLinks) return;
    setBusy(true);
    try {
      const batch = writeBatch(db);
      orderedLinks.forEach((item, idx) => {
        if (item.order !== idx) {
          batch.update(doc(db, 'links', item.id), {
            order: idx,
            updatedAt: serverTimestamp(),
          });
        }
      });
      await batch.commit();
      setOrderDirty(false);
      await onDataChanged();
      showStatus('success', 'Link order saved permanently.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'links');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-console-title"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-md"
      />

      <div className="glass-surface relative z-10 flex h-full sm:h-auto sm:max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden sm:rounded-3xl">
        {/* Top Admin Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 border border-violet-400/30 text-violet-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 id="admin-console-title" className="font-display text-lg font-semibold text-white truncate">
                Sengra links Admin
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                {user ? `Signed in as ${user.email}` : 'Manage links, follower counters & profile'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/10 px-3 py-2 text-xs font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin dashboard"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {!authReady ? (
            <div className="py-16 text-center text-sm text-zinc-400">
              Checking authentication state...
            </div>
          ) : !user ? (
            <div className="mx-auto max-w-md py-10 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 border border-violet-400/30 text-violet-300">
                <LogIn className="h-6 w-6" />
              </div>
              <h3 className="font-display text-xl font-semibold text-white">
                Sign in to manage Sengra links
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                Authenticate with your Google admin account to add, edit, reorder, or delete links and update your profile photo.
              </p>
              {authError && (
                <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {authError}
                </p>
              )}
              <button
                type="button"
                onClick={onSignIn}
                className="mt-6 inline-flex items-center justify-center gap-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 px-6 py-3 text-sm font-semibold text-white transition-colors shadow-[0_10px_28px_-8px_rgba(124,58,237,0.75)]"
              >
                <LogIn className="h-4 w-4" />
                Continue with Google
              </button>
            </div>
          ) : !isAdmin ? (
            <div className="mx-auto max-w-md py-10 text-center">
              <h3 className="font-display text-xl font-semibold text-white">
                Admin access required
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                Signed in as <span className="text-zinc-200 font-mono">{user.email}</span>. Only the authorized owner account can modify Sengra links.
              </p>
              <button
                type="button"
                onClick={onSignOut}
                className="mt-6 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] hover:bg-white/10 px-5 py-2.5 text-sm font-medium text-white transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Switch Google Account
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Status banner */}
              {statusMessage && (
                <div
                  className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                    statusMessage.type === 'success'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  <span>{statusMessage.text}</span>
                  <button
                    type="button"
                    onClick={() => setStatusMessage(null)}
                    className="text-current opacity-70 hover:opacity-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* First-time database seeding prompt */}
              {(!hasSavedProfile || !hasSavedLinks) && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-violet-400/30 bg-violet-500/10 p-4 sm:p-5">
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      Initialize Permanent Database
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-zinc-300">
                      Save the default profile and 8 starter links (YouTube, Instagram, Facebook, WhatsApp, Telegram, Website, Gaming, Discord) into Firestore so you can customize or reorder them.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleInitializeDatabase}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
                  >
                    <Database className="h-4 w-4" />
                    Save Starter Data
                  </button>
                </div>
              )}

              {/* Segmented Tabs + Primary Action */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-black/40 p-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('links')}
                    className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      activeTab === 'links'
                        ? 'bg-violet-600 text-white shadow-sm'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Manage Links ({orderedLinks.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      activeTab === 'profile'
                        ? 'bg-violet-600 text-white shadow-sm'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Profile &amp; Photo
                  </button>
                </div>

                {activeTab === 'links' && (
                  <div className="flex items-center gap-2.5">
                    {orderDirty && hasSavedLinks && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleSaveOrder}
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/20 hover:bg-emerald-500/30 px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-100 transition-colors whitespace-nowrap"
                      >
                        <Save className="h-4 w-4" />
                        Save Order
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={openNewLinkModal}
                      className="inline-flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shadow-[0_8px_20px_-6px_rgba(124,58,237,0.65)]"
                    >
                      <Plus className="h-4 w-4" />
                      Add Link
                    </button>
                  </div>
                )}
              </div>

              {/* Tab 1: Links Manager */}
              {activeTab === 'links' && (
                <div className="space-y-3">
                  {!hasSavedLinks && (
                    <p className="text-xs text-zinc-400">
                      Showing starter preview links. Click <strong className="text-zinc-200">Save Starter Data</strong> above or <strong className="text-zinc-200">Add Link</strong> to store links in Firestore.
                    </p>
                  )}

                  {orderedLinks.length === 0 ? (
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-10 text-center">
                      <p className="text-sm text-zinc-400">No links added yet.</p>
                      <button
                        type="button"
                        onClick={openNewLinkModal}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white"
                      >
                        <Plus className="h-4 w-4" />
                        Add Your First Link
                      </button>
                    </div>
                  ) : (
                    <Reorder.Group
                      axis="y"
                      values={orderedLinks}
                      onReorder={handleReorderDrag}
                      className="space-y-2.5"
                    >
                      {orderedLinks.map((item, idx) => {
                        const meta = PLATFORM_META[item.platform] || PLATFORM_META.custom;
                        return (
                          <Reorder.Item
                            key={item.id}
                            value={item}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 transition-colors hover:border-white/15 ${
                              !item.isActive ? 'opacity-55' : ''
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                title="Drag to reorder"
                                className="cursor-grab active:cursor-grabbing text-zinc-500 hover:text-zinc-300 p-1"
                              >
                                <GripVertical className="h-4 w-4" />
                              </span>

                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${meta.iconBg}`}
                              >
                                <BrandIcon platform={item.platform} className="h-4 w-4" />
                              </div>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-display text-sm font-semibold text-white truncate">
                                    {item.title}
                                  </span>
                                  {!item.isActive && (
                                    <span className="text-[11px] font-mono text-amber-300">
                                      Hidden
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 text-xs text-zinc-400 truncate">
                                  <span className="truncate max-w-[200px] sm:max-w-[260px] font-mono">
                                    {item.url}
                                  </span>
                                  {item.followerCount && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono tabular-nums text-violet-300">
                                        {item.followerCount}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0 || !hasSavedLinks}
                                onClick={() => moveItem(idx, -1)}
                                title="Move up"
                                aria-label={`Move ${item.title} up`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white disabled:opacity-30"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === orderedLinks.length - 1 || !hasSavedLinks}
                                onClick={() => moveItem(idx, 1)}
                                title="Move down"
                                aria-label={`Move ${item.title} down`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white disabled:opacity-30"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busy || !hasSavedLinks}
                                onClick={() => handleToggleActive(item)}
                                title={item.isActive ? 'Hide link' : 'Show link'}
                                aria-label={item.isActive ? `Hide ${item.title}` : `Show ${item.title}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white disabled:opacity-30"
                              >
                                {item.isActive ? (
                                  <Eye className="h-3.5 w-3.5" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                disabled={busy || !hasSavedLinks}
                                onClick={() => openEditLinkModal(item)}
                                title="Edit link"
                                aria-label={`Edit ${item.title}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-violet-500/20 hover:border-violet-400/40 hover:text-white disabled:opacity-30"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>

                              {confirmDeleteId === item.id ? (
                                <div className="flex items-center gap-1 ml-1">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleDeleteLink(item.id)}
                                    className="rounded-lg bg-rose-600 hover:bg-rose-500 px-2.5 py-1.5 text-xs font-medium text-white"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="rounded-lg border border-white/10 px-2 py-1.5 text-xs text-zinc-300 hover:text-white"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy || !hasSavedLinks}
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  title="Delete link"
                                  aria-label={`Delete ${item.title}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:bg-rose-500/20 hover:border-rose-400/40 hover:text-rose-200 disabled:opacity-30"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </Reorder.Item>
                        );
                      })}
                    </Reorder.Group>
                  )}
                </div>
              )}

              {/* Tab 2: Profile & Photo Upload */}
              {activeTab === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-6">
                  <div className="flex flex-col sm:flex-row items-center gap-6 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
                    <div className="relative h-24 w-24 shrink-0">
                      <img
                        src={avatarUrl || DEFAULT_AVATAR_PATH}
                        alt={displayName}
                        referrerPolicy="no-referrer"
                        className="h-24 w-24 rounded-full object-cover avatar-halo border border-white/15"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        aria-label="Upload new profile photo"
                        className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 hover:bg-violet-500 text-white border border-[#0b0714] shadow-lg transition-colors"
                      >
                        <Camera className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex-1 w-full space-y-3 text-center sm:text-left">
                      <div>
                        <h3 className="font-display text-base font-semibold text-white">
                          Profile Picture
                        </h3>
                        <p className="text-xs text-zinc-400">
                          Upload JPG, PNG, or WebP (auto-cropped square) or paste an image URL.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/12 px-4 py-2 text-xs font-medium text-white transition-colors"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          Upload Photo
                        </button>
                        <button
                          type="button"
                          onClick={() => setAvatarUrl(DEFAULT_AVATAR_PATH)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs text-zinc-400 hover:text-white transition-colors"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset Default
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between text-xs font-medium text-zinc-300 mb-1.5">
                        <label htmlFor="profile-name">Display Name</label>
                        <span className="font-mono tabular-nums text-zinc-500">
                          {displayName.length}/{VALIDATION_LIMITS.DISPLAY_NAME_MAX}
                        </span>
                      </div>
                      <input
                        id="profile-name"
                        type="text"
                        required
                        maxLength={VALIDATION_LIMITS.DISPLAY_NAME_MAX}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-violet-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-medium text-zinc-300 mb-1.5">
                        <label htmlFor="profile-username">Username</label>
                        <span className="font-mono tabular-nums text-zinc-500">
                          {username.length}/{VALIDATION_LIMITS.USERNAME_MAX}
                        </span>
                      </div>
                      <input
                        id="profile-username"
                        type="text"
                        required
                        maxLength={VALIDATION_LIMITS.USERNAME_MAX}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="@sengra"
                        className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm font-mono text-white placeholder-zinc-500 focus:border-violet-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-zinc-300 mb-1.5">
                      <label htmlFor="profile-tagline">Headline / Tagline</label>
                      <span className="font-mono tabular-nums text-zinc-500">
                        {tagline.length}/{VALIDATION_LIMITS.TAGLINE_MAX}
                      </span>
                    </div>
                    <input
                      id="profile-tagline"
                      type="text"
                      maxLength={VALIDATION_LIMITS.TAGLINE_MAX}
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      placeholder="Digital Creator · Gaming & Web Architecture"
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-violet-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-zinc-300 mb-1.5">
                      <label htmlFor="profile-bio">Bio</label>
                      <span className="font-mono tabular-nums text-zinc-500">
                        {bio.length}/{VALIDATION_LIMITS.BIO_MAX}
                      </span>
                    </div>
                    <textarea
                      id="profile-bio"
                      rows={3}
                      maxLength={VALIDATION_LIMITS.BIO_MAX}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-violet-400 focus:outline-none resize-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-avatar-url"
                      className="block text-xs font-medium text-zinc-300 mb-1.5"
                    >
                      Or Image URL (auto-filled when uploading photo)
                    </label>
                    <input
                      id="profile-avatar-url"
                      type="text"
                      value={avatarUrl.startsWith('data:') ? '[Uploaded compressed portrait]' : avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs font-mono text-zinc-300 placeholder-zinc-500 focus:border-violet-400 focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-6 py-2.5 text-sm font-semibold text-white transition-colors shadow-[0_8px_22px_-6px_rgba(124,58,237,0.7)]"
                    >
                      <Check className="h-4 w-4" />
                      Save Profile
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Link Sub-Modal */}
      {editingLink && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="link-editor-title"
        >
          <div
            onClick={() => setEditingLink(null)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />
          <form
            onSubmit={handleSaveLink}
            className="glass-surface relative z-10 w-full max-w-lg rounded-3xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 id="link-editor-title" className="font-display text-lg font-semibold text-white">
                {editingLink.id ? 'Edit Link' : 'Add New Link'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingLink(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-2">
                Platform Icon
              </label>
              <div className="grid grid-cols-5 gap-2">
                {(Object.keys(PLATFORM_META) as PlatformId[]).map((pid) => {
                  const p = PLATFORM_META[pid];
                  const selected = editingLink.platform === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => handlePlatformSelect(pid)}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] transition-colors ${
                        selected
                          ? 'border-violet-400 bg-violet-500/20 text-white'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-white'
                      }`}
                    >
                      <BrandIcon platform={pid} className="h-4 w-4" />
                      <span className="truncate w-full text-center">{p.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="link-title" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Title
                </label>
                <input
                  id="link-title"
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.LINK_TITLE_MAX}
                  value={editingLink.title}
                  onChange={(e) => setEditingLink({ ...editingLink, title: e.target.value })}
                  placeholder="YouTube"
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="link-category" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Category
                </label>
                <select
                  id="link-category"
                  value={editingLink.category}
                  onChange={(e) =>
                    setEditingLink({ ...editingLink, category: e.target.value as LinkCategory })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0d0917] px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                >
                  <option value="social">Social</option>
                  <option value="gaming">Gaming</option>
                  <option value="website">Website</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="link-url" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Destination URL
              </label>
              <input
                id="link-url"
                type="text"
                required
                maxLength={VALIDATION_LIMITS.LINK_URL_MAX}
                value={editingLink.url}
                onChange={(e) => setEditingLink({ ...editingLink, url: e.target.value })}
                placeholder={PLATFORM_META[editingLink.platform].placeholderUrl}
                className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 text-sm font-mono text-white focus:border-violet-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="link-followers" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Follower Counter (Optional)
                </label>
                <input
                  id="link-followers"
                  type="text"
                  maxLength={VALIDATION_LIMITS.FOLLOWER_COUNT_MAX}
                  value={editingLink.followerCount}
                  onChange={(e) =>
                    setEditingLink({ ...editingLink, followerCount: e.target.value })
                  }
                  placeholder="142K subscribers"
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="link-subtitle" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Short Subtitle (Optional)
                </label>
                <input
                  id="link-subtitle"
                  type="text"
                  maxLength={VALIDATION_LIMITS.SUBTITLE_MAX}
                  value={editingLink.subtitle}
                  onChange={(e) => setEditingLink({ ...editingLink, subtitle: e.target.value })}
                  placeholder="Daily streams & videos"
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={editingLink.isActive}
                onChange={(e) => setEditingLink({ ...editingLink, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-white/20 bg-black/50 text-violet-600 focus:ring-violet-500"
              />
              <span className="text-sm text-zinc-200">Visible on public profile</span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingLink(null)}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white"
              >
                <Save className="h-4 w-4" />
                {editingLink.id ? 'Update Link' : 'Save Link'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
