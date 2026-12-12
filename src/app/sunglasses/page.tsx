import { CategoryPage, categoryMetadata } from "../_catalogue/category-page";

export const metadata = categoryMetadata("sunglasses");

export default function Page() {
  return <CategoryPage category="sunglasses" />;
}
