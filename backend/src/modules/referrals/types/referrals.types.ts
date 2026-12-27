export interface ReferralHistoryEntry {
  action: string;
  detail?: string;
  at?: Date | string;
  actorId?: string;
  status?: string;
}

export interface ReferralInvitation {
  id?: string;
  email: string;
  status: string;
  delivery: string;
  error?: string;
  createdAt?: Date | string;
}

export interface ReferralReward {
  id?: string;
  type: string;
  status: 'eligible' | 'granted' | 'expired';
  sourceUserId?: string;
  createdAt?: Date | string;
}

export interface IReferrals {
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  userId?: string;
  trainerId?: string;
  adminId?: string;
  status?: string;
  referralCode?: string;
  inviterUserId?: string;
  inviteeUserId?: string;
  invitationEmail?: string;
  invitationStatus?: string;
  rewardStatus?: string;
  linkedRewardId?: string;
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}
