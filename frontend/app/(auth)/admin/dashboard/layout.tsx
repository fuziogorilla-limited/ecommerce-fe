import type { ReactNode } from "react";
import Link from "next/link";

export default function DashboardLayout({
    children,
}: {
    children: ReactNode;
}) {
    return (
        <div className="min-h-screen flex bg-gray-100">

            {/* Sidebar */}
            <aside className="w-64 bg-gray-900 text-white p-5">
                <h2 className="text-xl font-bold mb-8">
                    Fuzio Gorilla
                </h2>

                <nav className="flex flex-col gap-4">
                    <Link href="/admin/dashboard/home">
                        Dashboard
                    </Link>

                    <Link href="/admin/dashboard/inventory">
                        Inventory
                    </Link>

                    <Link href="/admin/dashboard/orders">
                        Orders
                    </Link>

                    <Link href="/admin/dashboard/suppliers">
                        Suppliers
                    </Link>

                    <Link href="/admin/dashboard/configurations">
                        Configurations
                    </Link>

                    <Link href="/admin/dashboard/settings">
                        Settings
                    </Link>
                </nav>
            </aside>

            {/* Main content */}
            <main className="flex-1 p-8">
                <header className="mb-8">
                    <h1 className="text-2xl font-bold">
                        Admin Dashboard
                    </h1>
                </header>

                {children}
            </main>

        </div>
    );
}