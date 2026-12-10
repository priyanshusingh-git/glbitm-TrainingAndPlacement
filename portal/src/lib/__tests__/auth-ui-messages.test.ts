import { getAuthErrorMessage } from '../auth-ui-messages';

describe('getAuthErrorMessage', () => {
  it('formats SERVICE_UNAVAILABLE errors with request reference without exposing internal details', () => {
    const message = getAuthErrorMessage(
      {
        code: 'SERVICE_UNAVAILABLE',
        detail: 'Service is temporarily unavailable. Please try again in a moment.',
        requestId: 'req-456',
      },
      { flow: 'login' }
    );

    expect(message).toBe(
      'Service is temporarily unavailable. Please try again in a moment. (Ref: req-456)'
    );
  });
});
