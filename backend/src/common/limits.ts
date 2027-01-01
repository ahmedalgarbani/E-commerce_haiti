const MINUTE = 60_000;

/**
 * Limits for guests, counted per address. Mobile networks put hundreds of phones behind one address,
 * so a burst of real customers must fit while a script that runs all day does not.
 */
export const LIMITS = {
  /** Saves something the restaurant has to read: an order, a booking, a review, a new account. */
  submit: { default: { limit: 30, ttl: 10 * MINUTE } },
  /** Each one stays on the disk. */
  picture: { default: { limit: 30, ttl: 60 * MINUTE } },
  /** Guessing passwords must stay slow. */
  password: { default: { limit: 20, ttl: 10 * MINUTE } },
  /** Asked again at every change of a basket. */
  quote: { default: { limit: 600, ttl: MINUTE } },
};
