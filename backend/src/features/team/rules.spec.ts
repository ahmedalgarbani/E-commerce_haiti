import { describe, expect, it } from 'vitest';
import { ALL_PERMISSIONS } from '../auth/permissions.js';
import { isWithinReach } from './rules.js';

const owner = { isOwner: true, permissions: ALL_PERMISSIONS };
const supervisor = { isOwner: false, permissions: ['team.manage' as const, 'orders.view' as const] };

describe('who may change whom', () => {
  it('lets an owner reach everyone, other owners included', () => {
    expect(isWithinReach({ isOwner: true, permissions: [] }, owner)).toBe(true);
    expect(isWithinReach({ isOwner: false, permissions: ['settings.manage'] }, owner)).toBe(true);
  });

  it('lets a supervisor reach those who hold no more than they do', () => {
    expect(isWithinReach({ isOwner: false, permissions: ['orders.view'] }, supervisor)).toBe(true);
    expect(isWithinReach({ isOwner: false, permissions: [] }, supervisor)).toBe(true);
  });

  it('keeps a supervisor away from owners and from wider roles', () => {
    expect(isWithinReach({ isOwner: true, permissions: [] }, supervisor)).toBe(false);
    expect(isWithinReach({ isOwner: false, permissions: ['orders.view', 'settings.manage'] }, supervisor)).toBe(false);
  });
});
