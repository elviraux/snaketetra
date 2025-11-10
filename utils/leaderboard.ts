import AsyncStorage from '@react-native-async-storage/async-storage';

const LEADERBOARD_KEY = '@snaketetra_leaderboard';
const MAX_LEADERBOARD_ENTRIES = 10;

export interface LeaderboardEntry {
  score: number;
  date: string; // ISO date string
  id: string; // Unique identifier for the entry
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const data = await AsyncStorage.getItem(LEADERBOARD_KEY);
    if (data) {
      return JSON.parse(data);
    }
    return [];
  } catch (error) {
    console.error('Failed to load leaderboard:', error);
    return [];
  }
}

export async function addScoreToLeaderboard(score: number): Promise<string | null> {
  try {
    const leaderboard = await getLeaderboard();

    // Create new entry
    const newEntry: LeaderboardEntry = {
      score,
      date: new Date().toISOString(),
      id: `${Date.now()}-${Math.random()}`, // Unique ID
    };

    // Add to leaderboard
    leaderboard.push(newEntry);

    // Sort by score (descending)
    leaderboard.sort((a, b) => b.score - a.score);

    // Keep only top 10
    const topScores = leaderboard.slice(0, MAX_LEADERBOARD_ENTRIES);

    // Save back to storage
    await AsyncStorage.setItem(LEADERBOARD_KEY, JSON.stringify(topScores));

    // Return entry ID if the new score made it to top 10, null otherwise
    return topScores.some(entry => entry.id === newEntry.id) ? newEntry.id : null;
  } catch (error) {
    console.error('Failed to add score to leaderboard:', error);
    return null;
  }
}

export async function isTopScore(score: number): Promise<boolean> {
  try {
    const leaderboard = await getLeaderboard();

    // If leaderboard has less than 10 entries, any score qualifies
    if (leaderboard.length < MAX_LEADERBOARD_ENTRIES) {
      return true;
    }

    // Check if score beats the lowest top 10 score
    const lowestTopScore = leaderboard[leaderboard.length - 1].score;
    return score > lowestTopScore;
  } catch (error) {
    console.error('Failed to check if top score:', error);
    return false;
  }
}

export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();
  return `${month}/${day}/${year}`;
}
