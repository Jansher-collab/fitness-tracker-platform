import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flag,
  Heart,
  MessageSquare,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react';
import { useAuthStore } from '../../../store/authStore';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { userDataService } from '../../../services/userDataService';

interface FeedItem {
  _id: string;
  source: 'community' | 'challenge';
  title: string;
  description: string;
  author: string;
  authorId: string;
  category: string;
  createdAt?: string;
  likedBy: string[];
  comments: Array<{ id?: string; author?: string; content?: string; createdAt?: string }>;
  isFlagged?: boolean;
  flagReason?: string;
}

type FilterType = 'all' | 'following' | 'discussions' | 'milestones';

function errorMessage(error: unknown, fallback: string): string {
  const details = error as { response?: { data?: { message?: string } } } | null | undefined;
  return details?.response?.data?.message || fallback;
}

interface FeedData {
  items: FeedItem[];
  followingIds: Set<string>;
}

async function fetchFeedData(): Promise<FeedData> {
  const [community, challenges, followed] = await Promise.all([
    userDataService.getCommunityPosts(),
    userDataService.getChallenges(),
    userDataService.getFollowing(),
  ]);
  const communityItems: FeedItem[] = community.map((post) => ({
    _id: String(post._id || post.id || ''),
    source: 'community',
    title: String(post.title || post.name || 'Community discussion'),
    description: String(post.description || post.metadata?.content || ''),
    author: String(post.metadata?.authorName || 'Community Member'),
    authorId: String(post.userId || post.metadata?.authorId || ''),
    category: String(post.metadata?.category || 'General'),
    createdAt: post.createdAt ? String(post.createdAt) : undefined,
    likedBy: Array.isArray(post.metadata?.likedBy)
      ? post.metadata.likedBy.map(String)
      : [],
    comments: Array.isArray(post.metadata?.comments) ? post.metadata.comments : [],
    isFlagged: Boolean(post.metadata?.isFlagged),
    flagReason: post.metadata?.flagReason ? String(post.metadata.flagReason) : undefined,
  }));
  const challengeItems: FeedItem[] = challenges.map((challenge) => ({
    _id: `challenge_${String(challenge._id || challenge.id || '')}`,
    source: 'challenge',
    title: String(challenge.title || challenge.name || 'Platform challenge'),
    description: String(challenge.description || ''),
    author: 'Fitness Tracker Platform',
    authorId: String(challenge.userId || ''),
    category: 'Challenge',
    createdAt: challenge.createdAt ? String(challenge.createdAt) : undefined,
    likedBy: [],
    comments: [],
  }));
  return {
    items: [...communityItems, ...challengeItems],
    followingIds: new Set(followed.map(String)),
  };
}

export const ActivityFeedDiscussionsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [replyInput, setReplyInput] = useState('');
  const [quickThought, setQuickThought] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<FeedItem | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reporting, setReporting] = useState(false);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadFeed = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchFeedData();
      setItems(data.items);
      setFollowingIds(data.followingIds);
    } catch (loadError) {
      setError(errorMessage(loadError, 'Unable to load the activity feed. Please try again.'));
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchFeedData()
      .then((data) => {
        if (!active) return;
        setItems(data.items);
        setFollowingIds(data.followingIds);
      })
      .catch((loadError) => {
        if (!active) return;
        setError(errorMessage(loadError, 'Unable to load the activity feed. Please try again.'));
        setItems([]);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      if (filter === 'discussions') return item.source === 'community' && item.category === 'Questions';
      if (filter === 'milestones') {
        return item.source === 'challenge' || ['Workouts', 'Motivation'].includes(item.category);
      }
      if (filter === 'following') {
        return item.source === 'community' && Boolean(item.authorId) && followingIds.has(item.authorId);
      }
      return true;
    });
  }, [items, filter, followingIds]);

  const toggleCheer = async (item: FeedItem) => {
    if (item.source !== 'community') return;
    try {
      await userDataService.toggleCommunityLike(item._id);
      await loadFeed();
    } catch (cheerError) {
      showToast(errorMessage(cheerError, 'Your cheer could not be saved.'));
    }
  };

  const handleReply = async (item: FeedItem) => {
    if (item.source !== 'community' || !replyInput.trim()) return;
    try {
      await userDataService.addCommunityComment(item._id, replyInput.trim());
      setReplyInput('');
      showToast('Reply added.');
      await loadFeed();
    } catch (replyError) {
      showToast(errorMessage(replyError, 'Your reply could not be saved.'));
    }
  };

  const handlePublish = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!quickThought.trim()) return;
    try {
      await userDataService.createCommunityPost({
        title: quickThought.trim().slice(0, 90),
        description: quickThought.trim(),
        status: 'active',
        metadata: {
          category: 'Motivation',
          content: quickThought.trim(),
          tags: [],
        },
      });
      setQuickThought('');
      showToast('Your update has been published.');
      await loadFeed();
    } catch (publishError) {
      showToast(errorMessage(publishError, 'Your update could not be published.'));
    }
  };

  const confirmReport = async () => {
    if (!reportTarget) return;
    const reason = reportReason.trim();
    if (!reason) return;
    setReporting(true);
    try {
      await userDataService.reportCommunityPost(reportTarget._id, reason);
      showToast('Report submitted for moderation.');
      setReportTarget(null);
      setReportReason('');
      await loadFeed();
    } catch (reportError) {
      showToast(errorMessage(reportError, 'Your report could not be submitted.'));
    } finally {
      setReporting(false);
    }
  };

  const toggleFollow = async (item: FeedItem) => {
    if (!item.authorId) {
      showToast('This creator cannot be followed.');
      return;
    }
    try {
      const result = await userDataService.toggleCommunityFollow(item.authorId);
      setFollowingIds(new Set(result.followedUserIds.map(String)));
      showToast(result.following ? `Following ${item.author}.` : `Unfollowed ${item.author}.`);
    } catch (followError) {
      showToast(errorMessage(followError, 'Your follow preference could not be saved.'));
    }
  };

  const filters: Array<{ id: FilterType; label: string }> = [
    { id: 'all', label: 'All Activity' },
    { id: 'following', label: 'Following' },
    { id: 'discussions', label: 'Discussions' },
    { id: 'milestones', label: 'Milestones' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#26332D] text-white px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3 border border-[#159B65]">
          <CheckCircle2 className="w-5 h-5 text-[#159B65]" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      <div className="bg-[#26332D] rounded-3xl p-7 text-white">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#EBF7F1] mb-2">
          <Activity className="w-4 h-4 text-[#159B65]" />
          Live Activity Feed
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Activity Feed & Discussions</h1>
            <p className="text-sm text-[#DDE7E2] mt-1">
              Community posts and platform challenges, synchronized with the live database.
            </p>
          </div>
          <button
            onClick={() => void loadFeed()}
            title="Reload activity feed"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/20 text-white text-xs font-bold hover:bg-white/10"
          >
            <RefreshCw className="w-4 h-4" />
            Reload
          </button>
        </div>
      </div>

      <form
        onSubmit={handlePublish}
        className="bg-white rounded-2xl border border-[#DDE7E2] p-4 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={quickThought}
          onChange={(event) => setQuickThought(event.target.value)}
          placeholder="Share a quick win or question with the community..."
          className="flex-1 px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs focus:outline-none focus:border-[#159B65]"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold"
        >
          <Send className="w-4 h-4" />
          Publish
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {filters.map((option) => (
          <button
            key={option.id}
            onClick={() => setFilter(option.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold ${
              filter === option.id
                ? 'bg-[#159B65] text-white'
                : 'bg-white border border-[#DDE7E2] text-[#4A5B53] hover:bg-[#F4F8F6]'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] p-12 text-center text-sm text-[#4A5B53]">
          Loading the live activity feed...
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] p-12 text-center">
          <p className="text-sm font-semibold text-[#26332D]">{error}</p>
          <button
            onClick={() => void loadFeed()}
            className="mt-4 px-4 py-2 bg-[#159B65] text-white text-xs font-bold rounded-xl"
          >
            Retry
          </button>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] p-12 text-center">
          <Sparkles className="w-10 h-10 text-[#159B65] mx-auto mb-3" />
          <p className="text-sm font-bold text-[#26332D]">No activity matches this view.</p>
          <p className="text-xs text-[#4A5B53] mt-1">Publish an update or follow a community member to build your feed.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((item) => {
            const isCommunity = item.source === 'community';
            const currentUserId = String(user?.id || '');
            const isCheered = Boolean(currentUserId && item.likedBy.includes(currentUserId));
            const isExpanded = activeThreadId === item._id;
            const isOwnPost = Boolean(item.authorId && item.authorId === currentUserId);
            return (
              <article key={item._id} className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
                      {isCommunity ? <MessageSquare className="w-4 h-4" /> : <Dumbbell className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-[#26332D]">{item.author}</h3>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F4F8F6] text-[#4A5B53]">
                          {item.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#4A5B53] flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        {item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Recent'}
                      </p>
                    </div>
                  </div>
                  {isCommunity && item.authorId && !isOwnPost && (
                    <button
                      onClick={() => void toggleFollow(item)}
                      className="px-3 py-1.5 rounded-xl border border-[#DDE7E2] text-xs font-bold text-[#4A5B53] hover:bg-[#F4F8F6] shrink-0"
                    >
                      {followingIds.has(item.authorId) ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>

                <h2 className="text-base font-bold text-[#26332D] mt-4">{item.title}</h2>
                <p className="text-sm text-[#4A5B53] mt-1 whitespace-pre-line">{item.description}</p>
                {item.isFlagged && (
                  <div className="mt-3 px-3 py-2 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] text-xs text-[#26332D]">
                    Submitted for moderation: {item.flagReason || 'Reported by a member'}
                  </div>
                )}

                {isCommunity && (
                  <div className="mt-4 pt-3 border-t border-[#DDE7E2] flex items-center gap-3 text-xs text-[#4A5B53] flex-wrap">
                    <button
                      onClick={() => void toggleCheer(item)}
                      className={`flex items-center gap-1.5 font-bold px-3 py-1.5 rounded-xl ${
                        isCheered ? 'bg-[#EBF7F1] text-[#159B65]' : 'hover:bg-[#F4F8F6]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isCheered ? 'fill-[#159B65] text-[#159B65]' : ''}`} />
                      {item.likedBy.length} Cheers
                    </button>
                    <button
                      onClick={() => setActiveThreadId(isExpanded ? null : item._id)}
                      className="flex items-center gap-1.5 font-bold px-3 py-1.5 rounded-xl hover:bg-[#F4F8F6]"
                    >
                      <MessageSquare className="w-4 h-4" />
                      {item.comments.length} Replies
                    </button>
                    <button
                      onClick={() => { setReportReason(''); setReportTarget(item); }}
                      className="flex items-center gap-1.5 font-bold px-3 py-1.5 rounded-xl hover:bg-[#F4F8F6]"
                    >
                      <Flag className="w-4 h-4" />
                      Report
                    </button>
                  </div>
                )}

                {isExpanded && isCommunity && (
                  <div className="mt-4 pt-4 border-t border-[#DDE7E2] space-y-3">
                    {item.comments.length > 0 ? (
                      item.comments.map((comment, index) => (
                        <div key={String(comment.id || index)} className="bg-[#F4F8F6] rounded-xl p-3 border border-[#DDE7E2]">
                          <p className="text-xs font-bold text-[#26332D]">{comment.author || 'Member'}</p>
                          <p className="text-xs text-[#4A5B53] mt-1">{comment.content}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-[#4A5B53]">No replies yet.</p>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={replyInput}
                        onChange={(event) => setReplyInput(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') void handleReply(item);
                        }}
                        placeholder="Write a reply..."
                        className="flex-1 px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs focus:outline-none focus:border-[#159B65]"
                      />
                      <button
                        onClick={() => void handleReply(item)}
                        className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold"
                      >
                        Reply
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!reportTarget}
        title="Report this discussion"
        description="Your reason is saved with the report and sent to moderators."
        icon={null}
        confirmLabel="Submit Report"
        loading={reporting}
        disableConfirm={!reportReason.trim()}
        onCancel={() => { setReportTarget(null); setReportReason(''); }}
        onConfirm={confirmReport}
      >
        <label htmlFor="discussion-report-reason" className="block text-xs font-bold text-[#26332D]">
          Reason for reporting
        </label>
        <textarea
          id="discussion-report-reason"
          rows={3}
          required
          value={reportReason}
          onChange={(event) => setReportReason(event.target.value)}
          placeholder="Explain why this discussion should be reviewed"
          className="mt-1 w-full resize-none rounded-xl border border-[#DDE7E2] bg-[#F4F8F6] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#159B65]"
        />
      </ConfirmDialog>
    </div>
  );
};

export default ActivityFeedDiscussionsPage;
