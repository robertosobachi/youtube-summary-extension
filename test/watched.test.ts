import { describe, expect, it } from 'vitest';
import { watchedLabel } from '../src/messages';

describe('watchedLabel', () => {
  it('shows the status of a refused Not interested and offers a retry, whatever the reason', () => {
    expect(watchedLabel({ sent: true, status: 403, reason: 'unread' })).toEqual({
      text: 'Error 403',
      retry: true,
    });
  });

  it('shows Done when the reason went through', () => {
    expect(watchedLabel({ sent: true, status: 200, reason: 'sent' })).toEqual({
      text: 'Done',
      retry: false,
    });
  });

  it('shows where the reason stopped when Not interested went through', () => {
    expect(watchedLabel({ sent: true, status: 200, reason: 'unread' })).toEqual({
      text: 'Reply unread',
      retry: false,
    });
  });

  it('shows the reason outcome when the Not interested status went unseen', () => {
    expect(watchedLabel({ sent: true, status: null, reason: 'refused' })).toEqual({
      text: 'Reason refused',
      retry: false,
    });
  });

  it('asks for a reload when nothing was dispatched', () => {
    expect(watchedLabel({ sent: false, status: null })).toEqual({
      text: 'Reload page',
      retry: false,
    });
  });
});
