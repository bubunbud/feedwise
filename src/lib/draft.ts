export function canResumeDraft(input: {
  status: string;
  submittedByUserId: string | null;
  userId: string;
  canFill: boolean;
  canReview: boolean;
}) {
  if (input.status !== "draft") return false;
  if (input.canReview) return true;
  if (input.submittedByUserId && input.submittedByUserId !== input.userId) return false;
  return input.canFill;
}

export function productAcceptsFeedback(product: { isActive: boolean; deletedAt: Date | null }) {
  return product.isActive && product.deletedAt == null;
}

export function draftResumeHref(productCode: string, resumeToken: string) {
  return `/f/${encodeURIComponent(productCode)}?draf=${encodeURIComponent(resumeToken)}`;
}
