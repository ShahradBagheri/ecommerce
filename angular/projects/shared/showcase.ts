export type ShowcaseItemType = 'BRAND' | 'PRODUCT' | 'CATEGORY' | 'SUBCATEGORY';

export interface ShowcaseItemResponse {
  id: number;
  type: ShowcaseItemType;
  targetId: number;
  name: string | null;
}

export interface ShowcaseResponse {
  id: number;
  imageUrl: string | null;
  mini: boolean | null;
  caption: string | null;
  priority: number | null;
  items: ShowcaseItemResponse[];
}
