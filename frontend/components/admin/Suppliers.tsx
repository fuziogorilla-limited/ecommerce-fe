"use client";

// components/admin/Suppliers.tsx
// Supplier directory: add, edit and remove the companies you buy from.

import { adminApi } from "@/lib/api";
import { useAdminCrud } from "@/hooks/useAdmin";
import CrudPanel, { type ColumnDef, type FieldDef } from "@/components/admin/CrudPanel";
import { PageHeader, fmtDate } from "@/components/admin/ui";
import type { AdminSupplier, SupplierInput } from "@/types/admin";

const fields: FieldDef[] = [
  { name: "company", label: "Company", type: "text", required: true, maxLength: 255, placeholder: "e.g. Sunrise Solar Ltd" },
  { name: "name", label: "Contact person", type: "text", required: true, maxLength: 150, placeholder: "e.g. Jane Wanjiru" },
  { name: "email", label: "Email", type: "text", required: true, placeholder: "sales@supplier.com", half: true },
  { name: "phone_number", label: "Phone number", type: "text", required: true, maxLength: 20, placeholder: "+254 700 000 000", half: true },
];

const columns: ColumnDef<AdminSupplier>[] = [
  {
    header: "Supplier",
    cell: (s) => (
      <div>
        <p className="font-medium">{s.company}</p>
        <p className="text-small">{s.name}</p>
      </div>
    ),
  },
  {
    header: "Contact",
    cell: (s) => (
      <div className="space-y-0.5">
        <a href={`mailto:${s.email}`} className="block break-all underline-offset-2 hover:underline">
          {s.email}
        </a>
        <a href={`tel:${s.phone_number.replace(/[^\d+]/g, "")}`} className="text-small block hover:underline">
          {s.phone_number}
        </a>
      </div>
    ),
  },
  { header: "Added", cell: (s) => <span className="whitespace-nowrap">{fmtDate(s.created_at)}</span> },
];

export default function Suppliers() {
  const suppliers = useAdminCrud<AdminSupplier, SupplierInput>(adminApi.supplier);

  return (
    <>
      <PageHeader
        title="Suppliers"
        description="The companies you source equipment and materials from."
      />
      <CrudPanel
        noun="supplier"
        crud={suppliers}
        fields={fields}
        columns={columns}
        defaults={{}}
        searchText={(s) => `${s.company} ${s.name} ${s.email} ${s.phone_number}`}
      />
    </>
  );
}