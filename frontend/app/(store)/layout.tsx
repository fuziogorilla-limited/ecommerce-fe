// app/(store)/layout.tsx
import Footer from "@/components/store/Footer";
import Header from "@/components/store/Header";
import { CartProvider } from "@/hooks/useProducts";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CartProvider>
      <Header />
      <main>{children}</main>
        <Footer />
      </CartProvider>
    </>
  );
}