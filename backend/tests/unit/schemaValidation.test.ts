import { SupportModel } from '../../src/modules/support/models/support.model';

describe('schema validation hardening', () => {
  it('rejects new support tickets without a name', async () => {
    const ticket = new SupportModel({ title: 'Missing name', status: 'open' });

    await expect(ticket.validate()).rejects.toThrow('name is required');
  });

  it('rejects unsupported support ticket statuses for new documents', async () => {
    const ticket = new SupportModel({ name: 'Invalid status ticket', status: 'not-a-status' });

    await expect(ticket.validate()).rejects.toThrow('status must be one of');
  });

  it('accepts supported support ticket statuses', async () => {
    const ticket = new SupportModel({ name: 'Valid ticket', status: 'in_progress' });

    await expect(ticket.validate()).resolves.toBeUndefined();
  });
});
