import type {
  ReceivedTradeLikeView,
  ShelfBookView,
} from '../../gateways/trade-views.js';
export interface GetTradeShelfOutput {
  like: ReceivedTradeLikeView;
  items: ShelfBookView[];
}
