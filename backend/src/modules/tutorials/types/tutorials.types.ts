export type TutorialAudience = 'public' | 'fitness';
export type PublicTutorialStatus = 'published' | 'unpublished';
export type FitnessTutorialStatus = 'pending' | 'approved' | 'rejected';

export interface ITutorial {
  id?: string;
  title: string;
  description?: string;
  category: string;
  videoId: string;
  sourceUrl: string;
  audience: TutorialAudience;
  status: PublicTutorialStatus | FitnessTutorialStatus;
  rejectionReason?: string;
  submittedBy?: string;
  reviewedBy?: string;
  reviewedAt?: Date;
  adminId?: string;
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}
