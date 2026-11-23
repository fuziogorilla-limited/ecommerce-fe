import { Suspense } from "react";
import Products from "@/components/store/Products";

export default function ProductsPage() {
  // Suspense is required because Products reads ?brand= via useSearchParams
  return (
    <Suspense fallback={null}>
      <Products />
    </Suspense>
  );
}