import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Flag,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  Share2,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../../store/authStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import {
  userDataService,
  type GenericRecord,
} from '../../../services/userDataService';
import { getErrorMessage } from '../../../utils/errorMessage';

interface CommunityComment {
  id?: string;
  author?: string;
  createdAt?: string;
  content?: string;
}

const CATEGORIES = ['All', 'Workouts', 'Nutrition', 'Motivation', 'Questions', 'Form Checks'];
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function actorName(record: GenericRecord): string {
  return String(record.metadata?.authorName || 'Community Member');
}

export const FitnessCommunityPage: React.FC = () => {
  const { user } = useAuthStore();
  const [posts, setPosts] = useState<GenericRecord[]>([]);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState('Workouts');
  const [newTags, setNewTags] = useState('');
  const [newImage, setNewImage] = useState<File | null>(null);
  const [dialog, setDialog] = useState<{ type: 'report' | 'delete'; post: GenericRecord } | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [dialogBusy, setDialogBusy] = useState(false);

  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3500);
  };

  const fetchFeedData = () =>
    Promise.all([
      userDataService.getCommunityPosts(),
      userDataService.getFollowing(),
    ]);

  const loadPosts = async () => {
    setLoading(true);
    setError(null);
    try {
      const [records, followed] = await fetchFeedData();
      setPosts(Array.isArray(records) ? records : []);
      setFollowingIds(new Set(followed.map(String)));
    } catch (loadError: unknown) {
      setError(getErrorMessage(loadError, 'Unable to load the community feed. Please try again.'));
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchFeedData()
      .then(([records, followed]) => {
        if (!active) return;
        setPosts(Array.isArray(records) ? records : []);
        setFollowingIds(new Set(followed.map(String)));
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(getErrorMessage(loadError, 'Unable to load the community feed. Please try again.'));
        setPosts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const category = String(post.metadata?.category || 'General');
      const matchesCategory = selectedCategory === 'All' || category === selectedCategory;
      const haystack = [
        post.title,
        post.name,
        post.description,
        post.metadata?.content,
        post.metadata?.authorName,
        ...(Array.isArray(post.metadata?.tags) ? post.metadata.tags : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return matchesCategory && (!query || haystack.includes(query));
    });
  }, [posts, selectedCategory, searchQuery]);

  const trendingTags = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach((post) => {
      const tags = Array.isArray(post.metadata?.tags) ? post.metadata.tags : [];
      tags.forEach((tag: unknown) => {
        const label = String(tag).trim();
        if (label) counts.set(label, (counts.get(label) || 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5);
  }, [posts]);

  const handleCreatePost = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) {
      showToast('Add a title and message before publishing.');
      return;
    }
    if (newImage && (!IMAGE_TYPES.includes(newImage.type) || newImage.size > MAX_IMAGE_BYTES)) {
      showToast('Choose a JPG, PNG, WEBP or GIF image no larger than 10 MB.');
      return;
    }
    setSubmitting(true);
    try {
      const imageUrl = newImage ? await userDataService.uploadPostImage(newImage) : undefined;
      const tags = newTags
        .split(',')
        .map((tag) => tag.trim().replace(/^#/, ''))
        .filter(Boolean);
      await userDataService.createCommunityPost({
        title: newTitle.trim(),
        description: newContent.trim(),
        status: 'active',
        metadata: {
          category: newCategory,
          content: newContent.trim(),
          tags,
          ...(imageUrl ? { imageUrl } : {}),
        },
      });
      setNewTitle('');
      setNewContent('');
      setNewTags('');
      setNewImage(null);
      setIsModalOpen(false);
      showToast('Your post has been shared with the community.');
      await loadPosts();
    } catch (createError: unknown) {
      showToast(getErrorMessage(createError, 'Your post could not be published. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (post: GenericRecord) => {
    try {
      await userDataService.toggleCommunityLike(String(post._id || post.id || ''));
      await loadPosts();
    } catch (likeError: unknown) {
      showToast(getErrorMessage(likeError, 'Your reaction could not be saved. Please try again.'));
    }
  };

  const handleAddComment = async (post: GenericRecord) => {
    const content = commentText.trim();
    if (!content) return;
    try {
      await userDataService.addCommunityComment(String(post._id || post.id || ''), content);
      setCommentText('');
      showToast('Comment published.');
      await loadPosts();
    } catch (commentError: unknown) {
      showToast(getErrorMessage(commentError, 'Your comment could not be saved. Please try again.'));
    }
  };

  const confirmDialog = async () => {
    if (!dialog) return;
    const postId = String(dialog.post._id || dialog.post.id || '');
    setDialogBusy(true);
    try {
      if (dialog.type === 'report') {
        const reason = reportReason.trim();
        if (!reason) return;
        await userDataService.reportCommunityPost(postId, reason);
        showToast('Report submitted for moderation review.');
      } else {
        await userDataService.deleteCommunityPost(postId);
        showToast('Post deleted.');
      }
      setDialog(null);
      setReportReason('');
      await loadPosts();
    } catch (dialogError: unknown) {
      showToast(getErrorMessage(dialogError, dialog.type === 'report'
        ? 'Your report could not be submitted. Please try again.'
        : 'The post could not be deleted.'));
    } finally {
      setDialogBusy(false);
    }
  };

  const toggleFollow = async (authorId: string) => {
    try {
      const result = await userDataService.toggleCommunityFollow(authorId);
      setFollowingIds(new Set(result.followedUserIds.map(String)));
      showToast(result.following ? 'You will now see this creator in your feed.' : 'Creator unfollowed.');
    } catch (followError: unknown) {
      showToast(getErrorMessage(followError, 'Your follow preference could not be saved.'));
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#26332D] text-white px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3 border border-[#159B65]">
          <CheckCircle2 className="w-5 h-5 text-[#159B65]" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      <div className="bg-[#26332D] rounded-3xl p-8 text-white shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#159B65]/20 text-[#EBF7F1] text-xs font-semibold mb-3">
              <Users className="w-3.5 h-3.5" />
              Community Feed
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Fitness Community</h1>
            <p className="text-[#DDE7E2] text-sm mt-1 max-w-xl">
              Share milestones, ask questions and report content that needs moderator attention.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => void loadPosts()}
              title="Reload community posts"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl border border-white/20 text-white font-bold hover:bg-white/10"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#159B65] text-white font-bold hover:bg-[#159B65] transition cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-5 h-5" />
              Create New Post
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#DDE7E2] flex flex-col lg:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto w-full lg:w-auto pb-2 lg:pb-0">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                selectedCategory === category
                  ? 'bg-[#159B65] text-white'
                  : 'bg-[#F4F8F6] text-[#4A5B53] hover:bg-[#EBF7F1]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search posts or authors..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-[#DDE7E2] rounded-xl text-xs focus:outline-none focus:border-[#159B65]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {loading ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2]">
              <p className="text-[#4A5B53] text-sm">Loading community stream...</p>
            </div>
          ) : error ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2]">
              <p className="text-sm font-semibold text-[#26332D]">{error}</p>
              <button
                onClick={() => void loadPosts()}
                className="mt-4 px-4 py-2 bg-[#159B65] text-white text-xs font-semibold rounded-xl"
              >
                Retry
              </button>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-[#DDE7E2]">
              <MessageSquare className="w-12 h-12 text-[#4A5B53] mx-auto mb-3" />
              <h3 className="text-base font-bold text-[#26332D]">No posts found</h3>
              <p className="text-xs text-[#4A5B53] mt-1">Be the first to share in this category.</p>
            </div>
          ) : (
            filteredPosts.map((post) => {
              const postId = String(post._id || post.id || '');
              const authorId = String(post.userId || '');
              const isOwnPost = Boolean(authorId && authorId === String(user?.id || ''));
              const likedBy = Array.isArray(post.metadata?.likedBy)
                ? post.metadata.likedBy.map(String)
                : [];
              const isLiked = Boolean(user?.id && likedBy.includes(String(user.id)));
              const comments = Array.isArray(post.metadata?.comments) ? post.metadata.comments : [];
              const isExpanded = activeCommentPostId === postId;
              const likesCount = Array.isArray(post.metadata?.likedBy)
                ? post.metadata.likedBy.length
                : Number(post.metadata?.likesCount || 0);
              return (
                <article key={postId} id={`post-${postId}`} className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
                  <div className="flex items-center justify-between pb-4 border-b border-[#DDE7E2] gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-[#EBF7F1] text-[#159B65] font-bold flex items-center justify-center text-sm shrink-0">
                        {actorName(post).charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#26332D] truncate">{actorName(post)}</h3>
                        <p className="text-xs text-[#4A5B53]">
                          {post.createdAt ? new Date(post.createdAt).toLocaleString() : 'Recent'}
                        </p>
                      </div>
                    </div>
                    {authorId && !isOwnPost && (
                      <button
                        onClick={() => void toggleFollow(authorId)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6] shrink-0"
                      >
                        {followingIds.has(authorId) ? 'Following' : 'Follow'}
                      </button>
                    )}
                  </div>

                  <div className="mt-4 space-y-3">
                    <span className="inline-block px-2.5 py-1 rounded-lg bg-[#F4F8F6] text-[#4A5B53] text-[11px] font-semibold">
                      {String(post.metadata?.category || 'General')}
                    </span>
                    <h2 className="text-base font-bold text-[#26332D] leading-snug">
                      {String(post.title || post.name || 'Community post')}
                    </h2>
                    <p className="text-[#4A5B53] text-sm leading-relaxed whitespace-pre-line">
                      {String(post.metadata?.content || post.description || '')}
                    </p>
                    {Boolean(post.metadata?.isFlagged) && (
                      <div className="px-3 py-2 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs text-[#26332D]">
                        Submitted for review: {String(post.metadata?.flagReason || 'Reported by a member')}
                      </div>
                    )}
                    {Boolean(post.metadata?.imageUrl) && (
                      <img
                        src={String(post.metadata?.imageUrl)}
                        alt="Post attachment"
                        className="w-full max-h-80 object-cover rounded-2xl border border-[#DDE7E2]"
                      />
                    )}
                    {Array.isArray(post.metadata?.tags) && post.metadata.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {post.metadata.tags.map((tag: unknown, index: number) => (
                          <button
                            key={`${tag}-${index}`}
                            onClick={() => setSearchQuery(String(tag))}
                            className="text-[11px] font-medium text-[#159B65] bg-[#EBF7F1] px-2 py-0.5 rounded-md"
                          >
                            #{String(tag)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#DDE7E2] flex items-center justify-between text-xs text-[#4A5B53] gap-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <button
                        onClick={() => void handleLike(post)}
                        className={`flex items-center gap-1.5 font-bold px-3 py-1.5 rounded-xl ${
                          isLiked ? 'bg-[#EBF7F1] text-[#159B65]' : 'hover:bg-[#F4F8F6]'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#159B65] text-[#159B65]' : ''}`} />
                        <span>{likesCount} Likes</span>
                      </button>
                      <button
                        onClick={() => setActiveCommentPostId(isExpanded ? null : postId)}
                        className="flex items-center gap-1.5 font-bold hover:bg-[#F4F8F6] px-3 py-1.5 rounded-xl"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>{comments.length} Comments</span>
                      </button>
                      <button
                        onClick={() => { setReportReason(''); setDialog({ type: 'report', post }); }}
                        className="flex items-center gap-1.5 font-bold hover:bg-[#F4F8F6] px-3 py-1.5 rounded-xl"
                        title="Report to moderators"
                      >
                        <Flag className="w-4 h-4" />
                        <span>Report</span>
                      </button>
                      {isOwnPost && (
                        <button
                          onClick={() => setDialog({ type: 'delete', post })}
                          className="flex items-center gap-1.5 font-bold hover:bg-[#F4F8F6] hover:text-[#26332D] px-3 py-1.5 rounded-xl"
                          title="Delete your post"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        void navigator.clipboard?.writeText(
                          `${window.location.origin}${window.location.pathname}#post-${postId}`
                        );
                        showToast('Post link copied.');
                      }}
                      className="p-2 hover:bg-[#F4F8F6] rounded-xl"
                      title="Share post"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-[#DDE7E2] space-y-3">
                      {comments.length > 0 ? (
                        (comments as CommunityComment[]).map((comment, index: number) => (
                          <div key={String(comment?.id || index)} className="bg-[#F4F8F6] rounded-2xl p-3 border border-[#DDE7E2]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-xs text-[#26332D]">{String(comment?.author || 'Member')}</span>
                              <span className="text-[10px] text-[#4A5B53]">
                                {comment?.createdAt ? new Date(comment.createdAt).toLocaleString() : ''}
                              </span>
                            </div>
                            <p className="text-xs text-[#4A5B53] mt-1">{String(comment?.content || '')}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-[#4A5B53] text-center py-2">No comments yet.</p>
                      )}
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={commentText}
                          onChange={(event) => setCommentText(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') void handleAddComment(post);
                          }}
                          placeholder="Write a constructive comment..."
                          className="flex-1 bg-white border border-[#DDE7E2] rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-[#159B65]"
                        />
                        <button
                          onClick={() => void handleAddComment(post)}
                          className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Reply
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>

        <div className="space-y-5">
          <div className="bg-white rounded-3xl p-6 border border-[#DDE7E2] shadow-sm">
            <h3 className="text-sm font-bold text-[#26332D] mb-4">Community Topics</h3>
            {trendingTags.length > 0 ? (
              <div className="space-y-3">
                {trendingTags.map(([tag, count]) => (
                  <button
                    key={tag}
                    onClick={() => setSearchQuery(tag)}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-[#F4F8F6]"
                  >
                    <span className="text-xs font-bold text-[#26332D]">#{tag}</span>
                    <span className="text-[11px] text-[#4A5B53]">{count} posts</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#4A5B53]">Tag your posts to see trending topics here.</p>
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">Create a Community Post</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-[#4A5B53]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePost} className="space-y-4 pt-4 text-xs">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="Post title"
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              />
              <textarea
                required
                value={newContent}
                onChange={(event) => setNewContent(event.target.value)}
                placeholder="Share your update"
                rows={4}
                className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={newCategory}
                  onChange={(event) => setNewCategory(event.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] outline-none"
                >
                  {CATEGORIES.filter((category) => category !== 'All').map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newTags}
                  onChange={(event) => setNewTags(event.target.value)}
                  placeholder="Tags (comma separated)"
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] outline-none"
                />
              </div>
              <label className="flex items-center justify-center gap-2 w-full px-3 py-3 rounded-xl border border-dashed border-[#159B65] bg-[#F4F8F6] text-[#159B65] font-bold cursor-pointer">
                <Upload className="w-4 h-4" />
                {newImage ? newImage.name : 'Attach an image (JPG, PNG, WEBP or GIF, max 10 MB)'}
                <input
                  type="file"
                  accept={IMAGE_TYPES.join(',')}
                  className="hidden"
                  onChange={(event) => setNewImage(event.target.files?.[0] || null)}
                />
              </label>
              {newImage && (
                <div className="flex items-center gap-2 text-[11px] text-[#4A5B53]">
                  <ImageIcon className="w-3.5 h-3.5" />
                  The image will be uploaded before the post is published.
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDE7E2] text-[#4A5B53] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Publishing...' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={dialog?.type === 'report'}
        title="Report this post"
        description="Your reason is saved with the report and sent to moderators."
        icon={null}
        confirmLabel="Submit Report"
        loading={dialogBusy}
        disableConfirm={!reportReason.trim()}
        onCancel={() => { setDialog(null); setReportReason(''); }}
        onConfirm={confirmDialog}
      >
        <label htmlFor="community-report-reason" className="block text-xs font-bold text-[#26332D]">
          Reason for reporting
        </label>
        <textarea
          id="community-report-reason"
          rows={3}
          required
          value={reportReason}
          onChange={(event) => setReportReason(event.target.value)}
          placeholder="Explain why this post should be reviewed"
          className="mt-1 w-full resize-none rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#159B65]"
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog?.type === 'delete'}
        title="Delete this post?"
        description="The post and its saved community activity will be removed."
        tone="danger"
        confirmLabel="Delete Post"
        loading={dialogBusy}
        onCancel={() => setDialog(null)}
        onConfirm={confirmDialog}
      />
    </div>
  );
};

export default FitnessCommunityPage;
