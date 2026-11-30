// app/(store)/layout.tsx
import Footer from "@/components/store/Footer";
import Header from "@/components/store/Header";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}