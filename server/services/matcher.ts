import { Item, Match } from '../../src/types.js';
import crypto from 'crypto';

export interface MatchCalculation {
  matchScore: number;
  matchingFactors: string[];
}

/**
 * Tokenizes text into normalized lowercase alphanumeric words, filtering out common stop words
 */
function tokenize(text: string): Set<string> {
  const stopWords = new Set([
    'a', 'an', 'the', 'in', 'on', 'at', 'by', 'for', 'with', 'about', 'against',
    'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
    'to', 'from', 'up', 'down', 'of', 'off', 'over', 'under', 'again', 'further',
    'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all', 'any',
    'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor',
    'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'can', 'will', 'just',
    'should', 'now', 'is', 'was', 'are', 'were', 'it', 'has', 'have', 'had', 'my',
    'i', 'me', 'left', 'found', 'lost', 'please', 'help', 'return',
  ]);

  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));

  return new Set(words);
}

/**
 * Calculates Jaccard similarity between two token sets
 */
function tokenSimilarity(tokensA: Set<string>, tokensB: Set<string>): number {
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let intersectionCount = 0;
  tokensA.forEach((token) => {
    if (tokensB.has(token)) {
      intersectionCount++;
    }
  });
  const unionCount = tokensA.size + tokensB.size - intersectionCount;
  return unionCount === 0 ? 0 : intersectionCount / unionCount;
}

/**
 * Checks string normalization and partial inclusion
 */
function fuzzyTextMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  return normA === normB || normA.includes(normB) || normB.includes(normA);
}

/**
 * Calculates match score and explainable factor list between a lost item and a found item
 */
export function calculateMatchScore(lostItem: Item, foundItem: Item): MatchCalculation {
  let score = 0;
  const factors: string[] = [];

  // 1. Category check (Critical baseline: up to 30 points)
  if (lostItem.category.toLowerCase() === foundItem.category.toLowerCase()) {
    score += 30;
    factors.push(`Identical Category (${lostItem.category}): +30%`);
  } else {
    // If categories don't match at all, they are almost certainly not the same item
    return {
      matchScore: 0,
      matchingFactors: ['Different Item Categories'],
    };
  }

  // 2. Brand similarity (up to 20 points)
  if (lostItem.brand && foundItem.brand) {
    if (fuzzyTextMatch(lostItem.brand, foundItem.brand)) {
      score += 20;
      factors.push(`Matching Brand (${lostItem.brand}): +20%`);
    } else {
      const lostBrandTokens = tokenize(lostItem.brand);
      const foundBrandTokens = tokenize(foundItem.brand);
      if (tokenSimilarity(lostBrandTokens, foundBrandTokens) > 0.4) {
        score += 15;
        factors.push(`Similar Brand Name (${lostItem.brand} / ${foundItem.brand}): +15%`);
      }
    }
  }

  // 3. Color matching (up to 15 points)
  if (lostItem.color && foundItem.color) {
    if (fuzzyTextMatch(lostItem.color, foundItem.color)) {
      score += 15;
      factors.push(`Matching Color (${lostItem.color}): +15%`);
    } else {
      const lostColors = tokenize(lostItem.color);
      const foundColors = tokenize(foundItem.color);
      const colorSim = tokenSimilarity(lostColors, foundColors);
      if (colorSim > 0) {
        const pts = Math.round(15 * colorSim);
        score += pts;
        factors.push(`Shared Color Tones (${lostItem.color} & ${foundItem.color}): +${pts}%`);
      }
    }
  }

  // 4. Campus Location proximity (up to 15 points)
  if (lostItem.location && foundItem.location) {
    if (fuzzyTextMatch(lostItem.location, foundItem.location)) {
      score += 15;
      factors.push(`Same Campus Zone (${lostItem.location}): +15%`);
    } else {
      const lostLocTokens = tokenize(lostItem.location);
      const foundLocTokens = tokenize(foundItem.location);
      const locSim = tokenSimilarity(lostLocTokens, foundLocTokens);
      if (locSim > 0.25) {
        const pts = Math.min(12, Math.round(locSim * 15));
        score += pts;
        factors.push(`Nearby Campus Location: +${pts}%`);
      }
    }
  }

  // 5. Date proximity (up to 10 points)
  if (lostItem.date && foundItem.date) {
    const d1 = new Date(lostItem.date).getTime();
    const d2 = new Date(foundItem.date).getTime();
    const diffDays = Math.abs(d1 - d2) / (1000 * 60 * 60 * 24);

    if (diffDays <= 1) {
      score += 10;
      factors.push(`Reported on or within 24h of date: +10%`);
    } else if (diffDays <= 3) {
      score += 7;
      factors.push(`Reported within 3 days: +7%`);
    } else if (diffDays <= 7) {
      score += 4;
      factors.push(`Reported within 1 week: +4%`);
    }
  }

  // 6. Title and Description Keywords (up to 10 points)
  const lostTokens = tokenize(`${lostItem.title} ${lostItem.description}`);
  const foundTokens = tokenize(`${foundItem.title} ${foundItem.description}`);
  const textSim = tokenSimilarity(lostTokens, foundTokens);
  if (textSim > 0.1) {
    const pts = Math.min(10, Math.round(textSim * 25));
    score += pts;
    factors.push(`Matching Title & Description Keywords: +${pts}%`);
  }

  // Cap at 99% (save 100% for admin confirmed recovery)
  const finalScore = Math.min(98, Math.max(0, score));

  return {
    matchScore: finalScore,
    matchingFactors: factors,
  };
}

/**
 * Evaluates candidate opposite items (LOST vs FOUND) and produces matches above threshold (>= 45%)
 */
export function findMatchesForNewItem(newItem: Item, allItems: Item[]): Match[] {
  const matches: Match[] = [];
  const targetType = newItem.type === 'LOST' ? 'FOUND' : 'LOST';

  // Opposing active items
  const candidates = allItems.filter(
    (item) =>
      item.id !== newItem.id &&
      item.type === targetType &&
      item.status !== 'RETURNED'
  );

  for (const candidate of candidates) {
    const lostItem = newItem.type === 'LOST' ? newItem : candidate;
    const foundItem = newItem.type === 'FOUND' ? newItem : candidate;

    const result = calculateMatchScore(lostItem, foundItem);

    if (result.matchScore >= 45) {
      matches.push({
        id: `match-${crypto.randomUUID().slice(0, 8)}`,
        lostItemId: lostItem.id,
        foundItemId: foundItem.id,
        matchScore: result.matchScore,
        matchingFactors: result.matchingFactors,
        status: 'POTENTIAL',
        createdAt: new Date().toISOString(),
      });
    }
  }

  // Sort highest score first
  matches.sort((a, b) => b.matchScore - a.matchScore);
  return matches;
}
