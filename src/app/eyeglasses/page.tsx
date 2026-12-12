import { CategoryPage, categoryMetadata } from "../_catalogue/category-page";

export const metadata = categoryMetadata("eyeglasses");

export default function Page() {
  return <CategoryPage category="eyeglasses" />;
}
