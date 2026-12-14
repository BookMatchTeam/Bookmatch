export interface LoanBookView {
  id: string;
  title: string;
  loanDays: number | null;
  coverUrl: string;
}
export interface RequesterView {
  id: string;
  name: string;
  photoUrl: string | null;
}
export interface ReceivedLoansView {
  newCount: number;
  items: {
    book: LoanBookView;
    pendingCount: number;
    newCount: number;
    latestRequesters: RequesterView[];
  }[];
}
export interface BookLoansView {
  book: LoanBookView;
  items: {
    id: string;
    createdAt: string;
    seen: boolean;
    requester: RequesterView & {
      memberSince: string;
      city: { name: string; uf: string };
      bio: string | null;
      genres: { id: string; name: string }[];
    };
  }[];
}
export interface SentLoansView {
  items: {
    id: string;
    status: 'PENDING' | 'APPROVED' | 'CLOSED';
    createdAt: string;
    book: LoanBookView;
    owner: { id: string; name: string };
    conversationId: string | null;
  }[];
}
