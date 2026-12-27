import React, { useState } from 'react';
import { CheckCircle2, Clock3, Edit2, Eye, EyeOff, Play, Trash2, XCircle } from 'lucide-react';
import { TutorialRecord, tutorialId } from '../../../services/tutorialsService';

interface TutorialCardProps {
  tutorial: TutorialRecord;
  canManage?: boolean;
  showStatus?: boolean;
  onEdit?: (tutorial: TutorialRecord) => void;
  onDelete?: (tutorial: TutorialRecord) => void;
  onReview?: (tutorial: TutorialRecord, decision: 'approve' | 'reject') => void;
  onTogglePublish?: (tutorial: TutorialRecord) => void;
}

const statusStyles: Record<string, string> = {
  published: 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/25',
  approved: 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/25',
  unpublished: 'bg-white text-[#4A5B53] border-[#DDE7E2]',
  pending: 'bg-[#FFF7E6] text-[#9A6B00] border-[#E6B422]/30',
  rejected: 'bg-[#FDF0F0] text-[#B42318] border-[#B42318]/20',
};

function StatusIcon({ status }: { status: string }) {
  if (status === 'published' || status === 'approved') return <CheckCircle2 className="w-3 h-3" />;
  if (status === 'pending') return <Clock3 className="w-3 h-3" />;
  if (status === 'rejected') return <XCircle className="w-3 h-3" />;
  return <EyeOff className="w-3 h-3" />;
}

export const TutorialCard: React.FC<TutorialCardProps> = ({
  tutorial,
  canManage = false,
  showStatus = false,
  onEdit,
  onDelete,
  onReview,
  onTogglePublish,
}) => {
  const [playing, setPlaying] = useState(false);
  const id = tutorialId(tutorial);
  const validVideoId = /^[A-Za-z0-9_-]{11}$/.test(tutorial.videoId || '');
  const status = String(tutorial.status || '').toLowerCase();

  return (
    <article className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden flex flex-col">
      <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-[#26332D] to-[#159B65]">
        {playing && validVideoId ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${tutorial.videoId}?rel=0&modestbranding=1`}
            title={`YouTube tutorial: ${tutorial.title}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            loading="lazy"
          />
        ) : (
          <button
            type="button"
            onClick={() => validVideoId && setPlaying(true)}
            disabled={!validVideoId}
            className="group absolute inset-0 flex h-full w-full items-center justify-center disabled:cursor-not-allowed"
            aria-label={`Play tutorial video: ${tutorial.title}`}
          >
            {validVideoId && (
              <img
                src={`https://i.ytimg.com/vi/${tutorial.videoId}/hqdefault.jpg`}
                alt={`Thumbnail for the tutorial video "${tutorial.title}"`}
                loading="lazy"
                width="480"
                height="360"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            )}
            <span className="absolute inset-0 bg-gradient-to-t from-[#26332D]/70 via-[#26332D]/10 to-transparent" />
            <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#159B65] shadow-lg transition-transform group-hover:scale-110">
              <Play className="h-5 w-5 fill-current" />
            </span>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#F4F8F6] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#4A5B53] border border-[#DDE7E2]">
            {tutorial.category}
          </span>
          {showStatus && status && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${statusStyles[status] || statusStyles.unpublished}`}
            >
              <StatusIcon status={status} />
              {status}
            </span>
          )}
          {tutorial.audience === 'fitness' && (
            <span className="text-[10px] font-semibold text-[#4A5B53]">Fitness video</span>
          )}
        </div>

        <h3 className="text-sm font-extrabold leading-snug text-[#26332D]">{tutorial.title}</h3>
        {tutorial.description ? (
          <p className="text-xs leading-relaxed text-[#4A5B53]">{tutorial.description}</p>
        ) : (
          <p className="text-xs italic text-[#4A5B53]/70">No description provided.</p>
        )}

        {status === 'rejected' && tutorial.rejectionReason ? (
          <p className="rounded-xl border border-[#B42318]/20 bg-[#FDF0F0] px-3 py-2 text-[11px] text-[#B42318]">
            <span className="font-bold">Review note: </span>
            {tutorial.rejectionReason}
          </p>
        ) : null}

        {canManage && id && (
          <div className="mt-auto flex flex-wrap gap-2 border-t border-[#DDE7E2] pt-3">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(tutorial)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F8F6] px-2.5 py-1.5 text-[11px] font-bold text-[#26332D] hover:bg-[#EBF7F1]"
              >
                <Edit2 className="h-3.5 w-3.5" /> Edit
              </button>
            )}
            {onTogglePublish && tutorial.audience === 'public' && (
              <button
                type="button"
                onClick={() => onTogglePublish(tutorial)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F8F6] px-2.5 py-1.5 text-[11px] font-bold text-[#26332D] hover:bg-[#EBF7F1]"
              >
                {status === 'published' ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {status === 'published' ? 'Unpublish' : 'Publish'}
              </button>
            )}
            {onReview && tutorial.audience === 'fitness' && status === 'pending' && (
              <>
                <button
                  type="button"
                  onClick={() => onReview(tutorial, 'approve')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#159B65] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#118052]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => onReview(tutorial, 'reject')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FDF0F0] px-2.5 py-1.5 text-[11px] font-bold text-[#B42318] hover:bg-[#FADCDC]"
                >
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </button>
              </>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(tutorial)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FDF0F0] px-2.5 py-1.5 text-[11px] font-bold text-[#B42318] hover:bg-[#FADCDC]"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
};

export default TutorialCard;
