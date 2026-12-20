import { addDays } from '../lib/dates';
/**
 * The seam between the app and its "intelligence".
 *
 * Screens only talk to `engine`. Today it is rule-based (word overlap, averages).
 * A learned model (e.g. on-device text embeddings for task similarity and automatic
 * categories) can implement the same interface and be swapped in here without
 * touching any UI code.
 */
import type { AppState, Sample } from '../store/types';
import { predict, type Prediction } from './predict';
import { weekReview, type WeekReview } from './week';

export interface InsightEngine {
  predict(samples: Sample[], title: string, guess: number | null): Prediction;
  /** A Monday–Sunday week (or this week so far): from `monday` up to and including `last`. */
  weekReview(state: AppState, monday?: string, last?: string): WeekReview;
}

export const ruleBasedEngine: InsightEngine = { predict, weekReview: (s, monday, last) => (monday && last ? weekReview(s, addDays(last, 1), monday) : weekReview(s)) };

export const engine: InsightEngine = ruleBasedEngine;
