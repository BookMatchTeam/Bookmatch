export interface ChangeNameOutput {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly city: {
    readonly id: number;
    readonly name: string;
    readonly uf: string;
  };
  readonly profilePhotoId: string | null;
  readonly profilePromptPending: boolean;
}
