import { Init1796600000000 } from './1796600000000-init.js';
import { AdminAccounts1796600100000 } from './1796600100000-admin-accounts.js';
import { AdminInactivity1796600200000 } from './1796600200000-admin-inactivity.js';

/** Every migration, in order. A new migration is added here too. */
export const MIGRATIONS = [
  Init1796600000000,
  AdminAccounts1796600100000,
  AdminInactivity1796600200000,
];
