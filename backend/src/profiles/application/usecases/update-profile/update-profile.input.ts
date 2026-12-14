export type UpdateProfileInput = {
  readonly userId: string;
  readonly bio: string | null;
  readonly genreIds: readonly string[];
};
