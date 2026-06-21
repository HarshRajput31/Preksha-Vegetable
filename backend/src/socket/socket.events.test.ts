import { describe, expect, it } from 'vitest';
import { ROOMS, SOCKET_EVENTS, STATUS_EVENT_MAP } from './socket.events';

describe('socket rooms', () => {
  it('builds a customer room from a user id', () => {
    expect(ROOMS.customer('123')).toBe('customer_123');
    expect(ROOMS.admin).toBe('admin_room');
  });
});

describe('status → event map', () => {
  it('maps order statuses to the correct customer events', () => {
    expect(STATUS_EVENT_MAP.VIEWED).toBe(SOCKET_EVENTS.ORDER_VIEWED);
    expect(STATUS_EVENT_MAP.APPROVED).toBe(SOCKET_EVENTS.ORDER_APPROVED);
    expect(STATUS_EVENT_MAP.PREPARING).toBe(SOCKET_EVENTS.ORDER_PREPARING);
    expect(STATUS_EVENT_MAP.OUT_FOR_DELIVERY).toBe(SOCKET_EVENTS.OUT_FOR_DELIVERY);
    expect(STATUS_EVENT_MAP.DELIVERED).toBe(SOCKET_EVENTS.ORDER_DELIVERED);
  });

  it('does not map SUBMITTED (admin-bound, no customer event)', () => {
    expect(STATUS_EVENT_MAP.SUBMITTED).toBeUndefined();
  });
});
