export interface Genre {
  readonly id: string;
  readonly name: string;
}

export interface ProfileData {
  readonly bio: string | null;
  readonly genres: Genre[];
}
