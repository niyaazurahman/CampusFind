import { Item, PlatformStats, PublicPlatformStats, Claim } from '../../src/types.js';
import { StoredUser } from '../db/seedData.js';

function buildCounts(items: Item[]): {
  categoryCounts: Record<string, number>;
  locationCounts: Record<string, number>;
} {
  const categoryCounts: Record<string, number> = {};
  const locationCounts: Record<string, number> = {};

  items.forEach((item) => {
    categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
    const locationKey = item.location.split('-')[0].trim();
    locationCounts[locationKey] = (locationCounts[locationKey] || 0) + 1;
  });

  return { categoryCounts, locationCounts };
}

export function calculatePublicStats(items: Item[]): PublicPlatformStats {
  const totalLost = items.filter((item) => item.type === 'LOST').length;
  const totalFound = items.filter((item) => item.type === 'FOUND').length;
  const returnedItems = items.filter((item) => item.status === 'RETURNED').length;
  const recoveryRate = items.length > 0 ? Math.round((returnedItems / items.length) * 100) : 0;
  const { categoryCounts, locationCounts } = buildCounts(items);

  return {
    totalLost,
    totalFound,
    returnedItems,
    recoveryRate,
    categoryCounts,
    locationCounts,
  };
}

export function calculatePlatformStats(
  users: StoredUser[],
  items: Item[],
  claims: Claim[]
): PlatformStats {
  const publicStats = calculatePublicStats(items);
  const pendingClaims = claims.filter(
    (claim) => claim.status === 'Pending' || claim.status === 'Under Review'
  ).length;

  return {
    totalUsers: users.length,
    activeClaims: claims.length,
    pendingClaims,
    ...publicStats,
  };
}
