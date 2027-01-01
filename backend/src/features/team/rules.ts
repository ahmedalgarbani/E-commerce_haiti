import type { Permission } from '../auth/permissions.js';
import type { SignedInUser } from '../auth/sessions.service.js';

type Holder = Pick<SignedInUser, 'isOwner' | 'permissions'>;

interface Role {
  isOwner: boolean;
  permissions: readonly string[];
}

export const holdsAll = (permissions: readonly string[], by: Holder) =>
  permissions.every((permission) => by.permissions.includes(permission as Permission));

/**
 * Whether someone may give this role to others, or change the account of a person who has it.
 * The two go together: whoever can set a password can also sign in with it.
 */
export const isWithinReach = (role: Role, by: Holder) => (by.isOwner || !role.isOwner) && holdsAll(role.permissions, by);
