"use client";

// components/admin/Variables.tsx
// The reference lists that products and variants draw on:
// brands, cities (delivery cost), colours, sizes and product images.

import { useState } from "react";
import { adminApi } from "@/lib/api";
import { useAdminCrud } from "@/hooks/useAdmin";
import { formatKES, mediaUrl } from "@/lib/site";
import CrudPanel, { type ColumnDef, type FieldDef } from "@/components/admin/CrudPanel";
import { Badge, PageHeader, Tabs, Thumb, fmtDate } from "@/components/admin/ui";
import type {
  AdminBrand, AdminCity, AdminColor, AdminProductImage, AdminSize,
  BrandInput, CityInput, ColorInput, ProductImageInput, SizeInput,
} from "@/types/admin";

type Tab = "brands" | "cities" | "colors" | "sizes" | "images";

const status = (active: boolean) => <Badge tone={active ? "success" : "muted"}>{active ? "Active" : "Hidden"}</Badge>;
const fileName = (url: string | null) => decodeURIComponent((url ?? "").split("/").pop() ?? "") || "Image";

/* ------------------------------ Fields ------------------------------ */

const brandFields: FieldDef[] = [
  { name: "name", label: "Name", type: "text", required: true, maxLength: 50 },
  { name: "promote", label: "Promote this brand in the store", type: "checkbox", half: true },
  { name: "is_active", label: "Active", type: "checkbox", half: true },
];

const cityFields: FieldDef[] = [
  { name: "name", label: "City", type: "text", required: true, maxLength: 20 },
  { name: "transport", label: "Transport fee (KES)", type: "number", required: true, step: "0.01", min: 0 },
  { name: "is_active", label: "Active (delivery available)", type: "checkbox" },
];

const nameOnly: FieldDef[] = [{ name: "name", label: "Name", type: "text", required: true, maxLength: 50 }];

const imageFields: FieldDef[] = [
  { name: "image", label: "Image", type: "image", required: true, help: "Used by products. Max 2 MB. Square images look best." },
];

/* ----------------------------- Columns ------------------------------ */

const brandColumns: ColumnDef<AdminBrand>[] = [
  { header: "Brand", cell: (b) => <span className="font-medium">{b.name}</span> },
  { header: "Promoted", cell: (b) => (b.promote ? <Badge tone="warning">Promoted</Badge> : "—") },
  { header: "Status", cell: (b) => status(b.is_active) },
];

// Display only: the backend sends money as a string and the UI never calculates with it.
const cityColumns: ColumnDef<AdminCity>[] = [
  { header: "City", cell: (c) => <span className="font-medium">{c.name}</span> },
  { header: "Transport fee", cell: (c) => formatKES(Number(c.transport)) },
  { header: "Status", cell: (c) => status(c.is_active) },
];

const simpleColumns = <T extends { name: string; added_on: string }>(label: string): ColumnDef<T>[] => [
  { header: label, cell: (r) => <span className="font-medium">{r.name}</span> },
  { header: "Added", cell: (r) => fmtDate(r.added_on) },
];

const imageColumns: ColumnDef<AdminProductImage>[] = [
  {
    header: "Image",
    cell: (i) => (
      <div className="flex items-center gap-3">
        <Thumb src={mediaUrl(i.image)} name="I" />
        <span className="text-small max-w-[18rem] truncate">{fileName(i.image)}</span>
      </div>
    ),
  },
  { header: "Added", cell: (i) => fmtDate(i.added_on) },
];

/* ------------------------------- Page ------------------------------- */

export default function Variables() {
  const [tab, setTab] = useState<Tab>("brands");

  const brands = useAdminCrud<AdminBrand, BrandInput>(adminApi.brand);
  const cities = useAdminCrud<AdminCity, CityInput>(adminApi.city);
  const colors = useAdminCrud<AdminColor, ColorInput>(adminApi.color);
  const sizes = useAdminCrud<AdminSize, SizeInput>(adminApi.size);
  const images = useAdminCrud<AdminProductImage, ProductImageInput>(adminApi.productImage, { fileFields: ["image"] });

  return (
    <>
      <PageHeader
        title="Variables"
        description="Reference lists used across the store: brands, delivery cities, colours, sizes and product images."
      />

      <Tabs
        active={tab}
        onChange={(id) => setTab(id as Tab)}
        tabs={[
          { id: "brands", label: "Brands", count: brands.items.length },
          { id: "cities", label: "Cities", count: cities.items.length },
          { id: "colors", label: "Colours", count: colors.items.length },
          { id: "sizes", label: "Sizes", count: sizes.items.length },
          { id: "images", label: "Product images", count: images.items.length },
        ]}
      />

      {tab === "brands" && (
        <CrudPanel
          noun="brand"
          crud={brands}
          fields={brandFields}
          columns={brandColumns}
          defaults={{ is_active: true }}
          searchText={(b) => b.name}
        />
      )}
      {tab === "cities" && (
        <CrudPanel
          noun="city"
          crud={cities}
          fields={cityFields}
          columns={cityColumns}
          defaults={{ is_active: true }}
          searchText={(c) => c.name}
        />
      )}
      {tab === "colors" && (
        <CrudPanel
          noun="colour"
          crud={colors}
          fields={nameOnly}
          columns={simpleColumns<AdminColor>("Colour")}
          defaults={{}}
          searchText={(c) => c.name}
        />
      )}
      {tab === "sizes" && (
        <CrudPanel
          noun="size"
          crud={sizes}
          fields={nameOnly}
          columns={simpleColumns<AdminSize>("Size")}
          defaults={{}}
          searchText={(s) => s.name}
        />
      )}
      {tab === "images" && (
        <CrudPanel noun="image" crud={images} fields={imageFields} columns={imageColumns} defaults={{}} />
      )}
    </>
  );
}