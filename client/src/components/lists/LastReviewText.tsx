import type { LastReview } from "../../types/catalogue.types"
import { formatDay } from "../../utils/formatDate"
import { RatingText } from "../trips/Rating"

/** How it turned out last time, said while there is still a choice. */
export function LastReviewText({ review }: { review: LastReview }) {
  return (
    <span className="mt-0.5 block text-xs text-fg-muted" data-cy="last-review">
      <RatingText rating={review.rating}>{`${review.note ? `: ${review.note}` : ""} (${review.marketName}, ${formatDay(review.purchasedOn, "d MMM")})`}</RatingText>
    </span>
  )
}
