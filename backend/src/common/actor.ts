/** Who caused a change. Every movement row names one. */
export interface Actor {
  kind: 'system' | 'customer' | 'staff';
  id: string | null;
  name: string;
}

export const SYSTEM_ACTOR: Actor = { kind: 'system', id: null, name: 'النظام' };

export const customerActor = (name: string): Actor => ({ kind: 'customer', id: null, name });
