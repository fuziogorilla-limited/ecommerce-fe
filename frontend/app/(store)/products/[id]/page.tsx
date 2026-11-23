import { Suspense } from "react";
import ProductVariants from "@/components/store/ProductVariant";

export default function ProductVariantsPage() {
  return (
    <Suspense fallback={<div className="section container-page"><div className="skeleton aspect-square max-w-md" /></div>}>
      <ProductVariants />
    </Suspense>
  );
}