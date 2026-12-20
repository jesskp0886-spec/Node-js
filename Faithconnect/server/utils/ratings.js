import { Review, Provider } from '../models/index.js';
// Recomputes a provider's rating from visible reviews (used on new review and when admin hides/unhides one).
export async function recomputeRating(providerId) {
  const [agg] = await Review.aggregate([{ $match: { providerId, isHidden: false } }, { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }]);
  await Provider.updateOne({ _id: providerId }, { ratingSummary: { avg: agg ? +agg.avg.toFixed(2) : 0, count: agg?.count || 0 } });
}
