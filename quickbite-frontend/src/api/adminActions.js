import { setUserActive } from './userService';
import { setOwnerRestaurantsSuspended } from './orderService';

export async function changeUserStatus(user, active) {
  await setUserActive(user.id, active);

  if (user.role === 'RESTAURANT_OWNER') {
    try {
      await setOwnerRestaurantsSuspended(user.id, !active);
    } catch (err) {
    throw new Error(
        `The account was updated, but the owner's restaurants could not be (${err.message}). Please try again.`,
        { cause: err },
      );
    }
  }
}