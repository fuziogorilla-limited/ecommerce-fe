// app/(store)/categories/[id]/page.tsx
import { Suspense } from "react";
import Categories from "@/components/store/Categories";

async function CategoryContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Categories key={id} id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<CategorySkeleton />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}

function CategorySkeleton() {
  return (
    <div className="container-page py-10">
      <div className="skeleton mb-6 h-8 w-1/3" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton aspect-[4/3]" />
        ))}
      </div>
    </div>
  );
}