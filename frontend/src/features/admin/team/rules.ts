import type { Account } from '@/lib/api/types';
import type { Member, Role } from '../types';

type Me = Pick<Account, 'id' | 'isOwner' | 'permissions'>;

/** The API holds these rules. They are repeated here only so that the screen does not offer what it would refuse. */
const isWithinReach = ({ isOwner, permissions }: Pick<Role, 'isOwner' | 'permissions'>, me: Me) =>
  (me.isOwner || !isOwner) && permissions.every((permission) => me.permissions.includes(permission));

export const mayHandOut = (role: Role, me: Me) => isWithinReach(role, me);
export const mayChange = (member: Member, me: Me) => isWithinReach(member, me);
