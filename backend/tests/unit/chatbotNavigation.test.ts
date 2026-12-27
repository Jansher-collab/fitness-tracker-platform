import { chatbotService } from '../../src/modules/chatbot/services/chatbot.service';
import { linksForEntry } from '../../src/modules/chatbot/data/navigation';

describe('Role-aware chatbot navigation', () => {
  it('exposes only the admin tutorial review link to admins', () => {
    const reply = chatbotService.answer('Where are the fitness tutorials?', 'admin');
    expect(reply.topic).toBe('Fitness video tutorials');
    expect(reply.links).toEqual([
      { label: 'Review video submissions', path: '/admin/tutorials' },
    ]);
  });

  it('exposes only the user tutorial link to members', () => {
    const reply = chatbotService.answer('Where are the fitness tutorials?', 'user');
    expect(reply.links).toEqual([
      { label: 'Fitness tutorials', path: '/user/tutorials' },
    ]);
  });

  it('never exposes panel links to signed-out visitors', () => {
    const reply = chatbotService.answer('Where can I see the fitness tutorials?');
    expect(reply.links).toEqual([]);
  });

  it('keeps public tutorial links available to every role', () => {
    expect(linksForEntry('tutorials-public')).toEqual([
      { label: 'Public tutorials', path: '/tutorials' },
    ]);
    expect(chatbotService.answer('How do the public tutorials work?', 'trainer').links).toContainEqual({
      label: 'Public tutorials',
      path: '/tutorials',
    });
  });

  it('does not give signed-in members guest-only authentication links', () => {
    const reply = chatbotService.answer('Where do I register?', 'user');
    expect(reply.links).toEqual([]);
  });

  it('routes members to messages-support for referrals and admins to coupons-referrals', () => {
    expect(linksForEntry('referrals', 'user')).toEqual([
      { label: 'Messages, support & referrals', path: '/user/messages-support' },
    ]);
    expect(linksForEntry('referrals', 'admin')).toEqual([
      { label: 'Manage coupons & referrals', path: '/admin/coupons-referrals' },
    ]);
    expect(linksForEntry('referrals')).toEqual([]);
  });
});
