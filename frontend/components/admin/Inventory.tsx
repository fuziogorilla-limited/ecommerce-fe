"use client";

// components/admin/Inventory.tsx
// Products, variants and categories.
// (Brands, colours, sizes, cities and product images live in Variables.tsx.)

import { useState } from "react";
import { adminApi } from "@/lib/api";
import { formatKES, mediaUrl } from "@/lib/site";
import { useAdminCrud } from "@/hooks/useAdmin";
import CrudPanel, { refId, refName, type ColumnDef, type FieldDef } from "@/components/admin/CrudPanel";
import { Badge, PageHeader, Tabs, Thumb } from "@/components/admin/ui";
import type {
  AdminBrand, AdminCategory, AdminColor, AdminProduct, AdminProductImage, AdminProductVariant, AdminSize,
  BrandInput, CategoryInput, ColorInput, ProductImageInput, ProductInput, ProductVariantInput, SizeInput,
} from "@/types/admin";

type Tab = "products" | "variants" | "categories";

const toOptions = (list: { id: string; name: string }[]) => list.map((i) => ({ value: i.id, label: i.name }));
const fileName = (url: string | null) => decodeURIComponent((url ?? "").split("/").pop() ?? "") || "Image";
// Display only: the backend sends money as strings and the UI never calculates with them.
const money = (v: string) => (Number.isNaN(Number(v)) ? v : formatKES(Number(v)));

export default function Inventory() {
  const [tab, setTab] = useState<Tab>("products");

  // One instance per list, shared by the tables and by the dropdowns in the forms.
  const categories = useAdminCrud<AdminCategory, CategoryInput>(adminApi.category, { fileFields: ["image"] });
  const brands = useAdminCrud<AdminBrand, BrandInput>(adminApi.brand);
  const images = useAdminCrud<AdminProductImage, ProductImageInput>(adminApi.productImage, { fileFields: ["image"] });
  const products = useAdminCrud<AdminProduct, ProductInput>(adminApi.product, { nullableFields: ["image"] });
  const variants = useAdminCrud<AdminProductVariant, ProductVariantInput>(adminApi.productVariant, {
    nullableFields: ["color", "size", "moq", "added_transport"],
  });
  const colors = useAdminCrud<AdminColor, ColorInput>(adminApi.color);
  const sizes = useAdminCrud<AdminSize, SizeInput>(adminApi.size);

  /* ------------------------------ Products ------------------------------ */

  // AdminProduct.image is the id of a ProductImages row.
  const imageOf = (p: AdminProduct) => mediaUrl(images.items.find((i) => i.id === p.image)?.image ?? null);

  const productFields: FieldDef[] = [
    { name: "name", label: "Name", type: "text", required: true, maxLength: 50 },
    { name: "description", label: "Description", type: "textarea", required: true, maxLength: 150 },
    { name: "brand", label: "Brand", type: "select", required: true, options: toOptions(brands.items), half: true },
    { name: "category", label: "Category", type: "select", required: true, options: toOptions(categories.items), half: true },
    {
      name: "image",
      label: "Product image",
      type: "select",
      options: images.items.map((i) => ({ value: i.id, label: `${fileName(i.image)} · ${i.id.slice(0, 4)}` })),
      preview: (id) => mediaUrl(images.items.find((i) => i.id === id)?.image ?? null),
      help: "Upload images first under Variables → Product images.",
    },
    { name: "is_active", label: "Active (visible in the store)", type: "checkbox", half: true },
    { name: "feature", label: "Featured on the home page", type: "checkbox", half: true },
  ];

  const productColumns: ColumnDef<AdminProduct>[] = [
    {
      header: "Product",
      cell: (p) => (
        <div className="flex items-center gap-3">
          <Thumb src={imageOf(p)} name={p.name} />
          <div className="min-w-0">
            <p className="font-medium">{p.name}</p>
            <p className="text-small line-clamp-1 max-w-[16rem]">{p.description}</p>
          </div>
        </div>
      ),
    },
    { header: "Brand", cell: (p) => refName(p.brand, brands.items) },
    { header: "Category", cell: (p) => refName(p.category, categories.items) },
    {
      header: "Status",
      cell: (p) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={p.is_active ? "success" : "muted"}>{p.is_active ? "Active" : "Hidden"}</Badge>
          {p.feature && <Badge tone="warning">Featured</Badge>}
        </div>
      ),
    },
  ];

  /* ------------------------------ Variants ------------------------------ */

  const variantFields: FieldDef[] = [
    { name: "product", label: "Product", type: "select", required: true, options: toOptions(products.items) },
    { name: "description", label: "Description", type: "text", required: true, maxLength: 100, placeholder: "e.g. 5 kW hybrid inverter" },
    { name: "color", label: "Colour", type: "select", options: toOptions(colors.items), half: true },
    { name: "size", label: "Size", type: "select", options: toOptions(sizes.items), half: true },
    { name: "buying_price", label: "Buying price (KES)", type: "number", required: true, step: "0.01", min: 0.01, half: true },
    { name: "selling_price", label: "Selling price (KES)", type: "number", required: true, step: "0.01", min: 0.01, half: true, help: "Cannot be lower than the buying price." },
    { name: "quantity", label: "Quantity in stock", type: "number", required: true, step: "1", min: 0, half: true },
    { name: "moq", label: "Minimum order qty", type: "number", step: "1", min: 1, half: true },
    { name: "added_transport", label: "Extra transport per unit (KES)", type: "number", step: "1", min: 0, half: true },
    { name: "is_active", label: "Active (visible in the store)", type: "checkbox", half: true },
    { name: "promote", label: "Promote as popular", type: "checkbox", half: true },
    { name: "specifications", label: "Specifications", type: "specs" },
  ];

  const variantColumns: ColumnDef<AdminProductVariant>[] = [
    {
      header: "Variant",
      cell: (v) => {
        const opts = [v.color ? refName(v.color, colors.items) : null, v.size ? refName(v.size, sizes.items) : null]
          .filter(Boolean)
          .join(" / ");
        return (
          <div>
            <p className="font-medium">{refName(v.product, products.items)}</p>
            <p className="text-small line-clamp-1 max-w-[16rem]">{[opts, v.description].filter(Boolean).join(" · ")}</p>
          </div>
        );
      },
    },
    { header: "Buying", cell: (v) => money(v.buying_price) },
    { header: "Selling", cell: (v) => <span className="font-medium">{money(v.selling_price)}</span> },
    {
      header: "Stock",
      cell: (v) => <Badge tone={v.quantity <= 0 ? "danger" : v.quantity <= 5 ? "warning" : "success"}>{v.quantity}</Badge>,
    },
    {
      header: "Status",
      cell: (v) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={v.is_active ? "success" : "muted"}>{v.is_active ? "Active" : "Hidden"}</Badge>
          {v.promote && <Badge tone="warning">Popular</Badge>}
        </div>
      ),
    },
  ];

  /* ----------------------------- Categories ----------------------------- */

  const categoryFields: FieldDef[] = [
    { name: "name", label: "Name", type: "text", required: true, maxLength: 50 },
    { name: "image", label: "Image", type: "image", help: "Max 2 MB." },
    { name: "is_active", label: "Active (visible in the store)", type: "checkbox" },
  ];

  const categoryColumns: ColumnDef<AdminCategory>[] = [
    {
      header: "Category",
      cell: (c) => (
        <div className="flex items-center gap-3">
          <Thumb src={mediaUrl(c.image)} name={c.name} />
          <span className="font-medium">{c.name}</span>
        </div>
      ),
    },
    {
      header: "Products",
      cell: (c) => products.items.filter((p) => refId(p.category) === c.id).length,
    },
    { header: "Status", cell: (c) => <Badge tone={c.is_active ? "success" : "muted"}>{c.is_active ? "Active" : "Hidden"}</Badge> },
  ];

  return (
    <>
      <PageHeader title="Inventory" description="Manage what the store sells: products, their variants and categories." />

      <Tabs
        active={tab}
        onChange={(id) => setTab(id as Tab)}
        tabs={[
          { id: "products", label: "Products", count: products.items.length },
          { id: "variants", label: "Variants", count: variants.items.length },
          { id: "categories", label: "Categories", count: categories.items.length },
        ]}
      />

      {tab === "products" && (
        <CrudPanel
          noun="product"
          crud={products}
          fields={productFields}
          columns={productColumns}
          defaults={{ is_active: true }}
          searchText={(p) => `${p.name} ${p.description}`}
          wide
        />
      )}
      {tab === "variants" && (
        <CrudPanel
          noun="variant"
          crud={variants}
          fields={variantFields}
          columns={variantColumns}
          defaults={{ is_active: true, quantity: 0, specifications: {} }}
          searchText={(v) => `${refName(v.product, products.items)} ${v.description}`}
          wide
        />
      )}
      {tab === "categories" && (
        <CrudPanel
          noun="category"
          crud={categories}
          fields={categoryFields}
          columns={categoryColumns}
          defaults={{ is_active: true }}
          searchText={(c) => c.name}
        />
      )}
    </>
  );
}