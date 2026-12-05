import { Suspense } from "react";
import OrderPayment from "@/components/store/OrderPayment";

// Same pattern as products/[id]: the client component reads the id with useParams.
// Suspense keeps cacheComponents happy, since the page depends on the URL.
export default function OrderPage() {
  return (
    <Suspense fallback={<section className="section"><div className="container-page"><div className="skeleton h-72" /></div></section>}>
      <OrderPayment />
    </Suspense>
  );
}