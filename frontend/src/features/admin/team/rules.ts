import type { Account } from '@/lib/api/types';
import type { Member, Role } from '../types';

type Me = Pick<Account, 'id' | 'isOwner' | 'permissions'>;

/** The API holds these rules. They are repeated here only so that the screen does not offer what it would refuse. */
export const mayChange = (member: Pick<Member, 'isOwner'>, me: Me) => !member.isOwner || me.isOwner;

export const mayHandOut = (role: Pick<Role, 'isOwner' | 'permissions'>, me: Me) =>
  role.isOwner ? me.isOwner : role.permissions.every((permission) => me.permissions.includes(permission));
