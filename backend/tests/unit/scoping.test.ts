import { UsersModel } from '../../src/modules/users/models/users.model';
import { isTrainerAssignedToClient } from '../../src/utils/scoping';
import { logger } from '../../src/utils/logger';

describe('trainer-client scope checks', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('maps scope database failures instead of returning false', async () => {
    jest.spyOn(logger, 'error').mockImplementation();
    jest.spyOn(UsersModel, 'exists').mockRejectedValueOnce(new Error('db down'));

    await expect(
      isTrainerAssignedToClient('507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012')
    ).rejects.toMatchObject({
      statusCode: 500,
      code: 'SCOPE_CHECK_FAILED',
    });
  });
});
