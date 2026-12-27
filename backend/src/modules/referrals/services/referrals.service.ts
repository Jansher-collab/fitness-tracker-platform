import { ReferralsModel } from '../models/referrals.model';
import { IReferrals } from '../types/referrals.types';
import { AppError } from '../../../shared/errors/AppError';
import { ENV } from '../../../config/env';
import { UsersModel } from '../../users/models/users.model';

function randomSuffix(length = 6): string {
  return Math.random().toString(36).slice(2, 2 + length).toUpperCase();
}

export class ReferralsService {
  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return ReferralsModel.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip(options.skip || 0)
      .limit(options.limit || 20)
      .exec();
  }

  async findById(id: string) {
    const item = await ReferralsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Referrals record not found', 404);
    }
    return item;
  }

  private async generateCode(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = `FIT-${randomSuffix()}-${randomSuffix(4)}`;
      const exists = await ReferralsModel.exists({ $or: [{ referralCode: code }, { 'metadata.referralCode': code }] });
      if (!exists) return code;
    }
    throw new AppError('Could not generate a unique referral code', 500);
  }

  private buildLink(code: string): string {
    return `${ENV.CLIENT_URL}/auth/register?ref=${encodeURIComponent(code)}`;
  }

  async ensureReferralRecord(userId: string) {
    let record = await ReferralsModel.findOne({
      userId,
      'metadata.referralOwner': true,
    }).sort({ createdAt: 1 });
    if (!record) {
      record = await ReferralsModel.findOne({ userId }).sort({ createdAt: 1 });
    }

    const metadata: Record<string, any> = { ...(record?.metadata || {}) };
    let code = String(record?.referralCode || metadata.referralCode || '').trim().toUpperCase();
    if (!code) {
      code = await this.generateCode();
      metadata.referralCode = code;
    }
    metadata.referralLink = this.buildLink(code);
    metadata.referralOwner = true;
    metadata.invitations = Array.isArray(metadata.invitations) ? metadata.invitations : [];
    metadata.rewards = Array.isArray(metadata.rewards) ? metadata.rewards : [];
    metadata.history = Array.isArray(metadata.history)
      ? metadata.history
      : [{ action: 'program_initialized', detail: 'Referral code issued', at: new Date() }];

    if (record) {
      record.referralCode = code;
      record.metadata = metadata;
      record.status = record.status || 'active';
      await record.save();
      return record;
    }

    return ReferralsModel.create({
      userId,
      name: 'Referral Program',
      title: 'Referral Program',
      description: 'Referral code, invitations and rewards for this member.',
      status: 'active',
      referralCode: code,
      metadata,
    });
  }

  async getSummary(userId: string) {
    const record = await this.ensureReferralRecord(userId);
    const code = String(record.referralCode || record.metadata?.referralCode || '');
    const invitations = Array.isArray(record.metadata?.invitations) ? record.metadata.invitations : [];
    const history = Array.isArray(record.metadata?.history) ? record.metadata.history : [];
    const joined = await ReferralsModel.find({ inviterUserId: userId }).sort({ createdAt: -1 }).exec();
    const eligibleRewards = joined.filter((item) => item.rewardStatus === 'eligible');

    return {
      recordId: String(record._id),
      referralCode: code,
      referralLink: record.metadata?.referralLink || this.buildLink(code),
      invitations,
      history: [
        ...history,
        ...joined.map((item) => ({
          action: 'referral_joined',
          detail: `Invited member joined using ${item.metadata?.referralCode || item.referralCode}`,
          at: item.createdAt,
          status: item.rewardStatus || 'eligible',
          actorId: item.inviteeUserId && String(item.inviteeUserId),
        })),
      ],
      stats: {
        invitationsSent: invitations.length,
        joinedMembers: joined.length,
        eligibleRewards: eligibleRewards.length,
      },
    };
  }

  async invite(userId: string, email: string) {
    const record = await this.ensureReferralRecord(userId);
    const metadata: Record<string, any> = { ...(record.metadata || {}) };
    const invitations = Array.isArray(metadata.invitations) ? [...metadata.invitations] : [];
    const history = Array.isArray(metadata.history) ? [...metadata.history] : [];
    const existing = invitations.find((item: Record<string, any>) => item.email === email);
    if (existing) {
      return {
        invitation: existing,
        referralCode: record.referralCode,
        referralLink: metadata.referralLink,
        status: 'CONFIGURATION REQUIRED',
        classification: 'BLOCKED',
      };
    }

    const invitation = {
      id: `inv_${randomSuffix(10)}`,
      email,
      status: 'configuration_required',
      delivery: 'BLOCKED',
      error: 'SMTP credentials are not configured. The invitation was recorded but not delivered.',
      createdAt: new Date(),
    };
    invitations.push(invitation);
    history.push({
      action: 'invitation_recorded',
      detail: `Invitation prepared for ${email}; delivery blocked by SMTP configuration`,
      at: new Date(),
      status: 'configuration_required',
      actorId: userId,
    });
    metadata.invitations = invitations;
    metadata.history = history;
    record.metadata = metadata;
    await record.save();

    return {
      invitation,
      referralCode: record.referralCode,
      referralLink: metadata.referralLink,
      status: 'CONFIGURATION REQUIRED',
      classification: 'BLOCKED',
    };
  }

  async redeem(userId: string, code: string, inviteeEmail?: string) {
    const normalizedCode = code.trim().toUpperCase();
    const owner = await ReferralsModel.findOne({
      $or: [{ referralCode: normalizedCode }, { 'metadata.referralCode': normalizedCode }],
    }).sort({ createdAt: 1 });
    if (!owner) {
      throw new AppError('Referral code is not valid', 404);
    }
    const ownerUserId = String(owner.userId || owner.inviterUserId || '');
    if (ownerUserId === userId) {
      throw new AppError('You cannot use your own referral code', 400);
    }

    const invitee = await UsersModel.findById(userId).select('email name').exec();
    const existing = await ReferralsModel.findOne({
      userId,
      'metadata.referralCode': normalizedCode,
      'metadata.inviteeUserId': userId,
    });
    if (existing) return existing;

    const rewardId = `reward_${randomSuffix(10)}`;
    const record = await ReferralsModel.create({
      userId,
      inviterUserId: ownerUserId,
      inviteeUserId: userId,
      invitationEmail: inviteeEmail || invitee?.email,
      invitationStatus: 'joined',
      rewardStatus: 'eligible',
      linkedRewardId: rewardId,
      name: 'Referral Join',
      title: 'Referral reward eligible',
      description: `Joined using referral code ${normalizedCode}.`,
      status: 'active',
      metadata: {
        referralCode: normalizedCode,
        referralOwner: false,
        inviterUserId: ownerUserId,
        inviteeUserId: userId,
        status: 'joined',
        rewardStatus: 'eligible',
        rewardType: 'registration_credit',
        joinedAt: new Date(),
      },
    });

    const ownerMetadata: Record<string, any> = { ...(owner.metadata || {}) };
    const ownerHistory = Array.isArray(ownerMetadata.history) ? [...ownerMetadata.history] : [];
    ownerHistory.push({
      action: 'referral_joined',
      detail: `Referral code ${normalizedCode} was used by ${inviteeEmail || invitee?.email || 'a new member'}`,
      at: new Date(),
      status: 'eligible',
      actorId: userId,
    });
    ownerMetadata.history = ownerHistory;
    ownerMetadata.rewards = Array.isArray(ownerMetadata.rewards)
      ? [...ownerMetadata.rewards, { id: rewardId, type: 'registration_credit', status: 'eligible', sourceUserId: userId }]
      : [{ id: rewardId, type: 'registration_credit', status: 'eligible', sourceUserId: userId }];
    owner.metadata = ownerMetadata;
    await owner.save();

    return record;
  }

  async create(data: Partial<IReferrals>) {
    const payload: Record<string, any> = { ...data };
    const metadata: Record<string, any> = { ...(payload.metadata || {}) };
    if (!payload.referralCode && !metadata.referralCode) {
      payload.referralCode = await this.generateCode();
      metadata.referralCode = payload.referralCode;
    }
    metadata.referralLink = metadata.referralLink || this.buildLink(payload.referralCode || metadata.referralCode);
    payload.metadata = metadata;
    return ReferralsModel.create(payload);
  }

  async update(id: string, data: Partial<IReferrals>) {
    const item = await ReferralsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Referrals record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await ReferralsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Referrals record not found to delete', 404);
    }
    return item;
  }
}

export const referralsService = new ReferralsService();
