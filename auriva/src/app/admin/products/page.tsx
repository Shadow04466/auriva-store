"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Upload, X, Check, Pin } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import type { Product } from "@/lib/types";

const EMPTY: Partial<Product> = {
  name: "", product_code: "", category_slug: "lawn", suit_type: "3-Piece",
  season: "Summer", color: "", price_pkr: 0, discount_price_pkr: null, stock: 10,
  description: "", shirt_fabric: "", shirt_dimensions: "", trouser_fabric: "",
  dupatta_fabric: "", embroidery_details: "", print_details: "",
  images: ["/images/prod-mahoor-1.svg"],
  is_new_arrival: false, is_best_seller: false, is_featured: false,
};

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploadingImages, setUploadingImages] = useState(false);

  const compressImageToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image file"));
        img.onload = () => {
          // Future uploads: smaller + lighter, so new product photos do
          // not re-create the data-URI bloat that slowed the homepage.
          const maxW = 800;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Canvas unavailable"));
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.75));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingImages(true);
    setError(null);
    try {
      const uploaded = await Promise.all(files.map(compressImageToDataUrl));
      setEditing((p) =>
        p ? { ...p, images: [...(Array.isArray(p.images) ? p.images : []), ...uploaded] } : p
      );
    } catch (err) {
      setError((err as Error).message || "Image upload failed.");
    } finally {
      setUploadingImages(false);
      e.target.value = "";
    }
  };

  const addImageUrl = () => {
    const url = newImageUrl.trim();
    if (!url) return;
    setEditing((p) =>
      p ? { ...p, images: [...(Array.isArray(p.images) ? p.images : []), url] } : p
    );
    setNewImageUrl("");
  };

  const removeImageAt = (idx: number) => {
    setEditing((p) =>
      p
        ? {
            ...p,
            images: (Array.isArray(p.images) ? p.images : []).filter((_, i) => i !== idx),
          }
        : p
    );
  };

  const pinImageAsMain = (idx: number) => {
    setEditing((p) => {
      if (!p || !Array.isArray(p.images) || idx <= 0 || idx >= p.images.length) return p;
      const next = [...p.images];
      const [selected] = next.splice(idx, 1);
      next.unshift(selected);
      return { ...p, images: next };
    });
  };

  const loadProducts = useCallback(async () => {
    const res = await fetch("/api/products");
    if (res.status === 401) { router.replace("/admin"); return; }
    const data = await res.json();
    setProducts(data.products || []);
    setLoading(false);
  }, [router]);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const isNew = !editing.id;
      const url = isNew ? "/api/products" : `/api/products/${editing.id}`;
      const method = isNew ? "POST" : "PATCH";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Save failed."); return; }
      setEditing(null);
      await loadProducts();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    if (!confirm("Delete this product?")) return;
    setDeleting(id);
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    await loadProducts();
    setDeleting(null);
  };

  const field = (key: keyof Product, label: string, type: "text" | "number" | "textarea" | "checkbox" = "text") => {
    const val = editing?.[key];
    if (type === "checkbox") return (
      <label key={key} className="flex items-center gap-2 text-xs cursor-pointer">
        <input
          type="checkbox"
          checked={Boolean(val)}
          onChange={(e) => setEditing((p) => ({ ...p!, [key]: e.target.checked }))}
          className="accent-[#302720]"
        />
        {label}
      </label>
    );
    if (type === "textarea") return (
      <div key={key}>
        <label className="block text-xs uppercase tracking-wider text-[#A39482] mb-1">{label}</label>
        <textarea
          rows={2}
          value={String(val ?? "")}
          onChange={(e) => setEditing((p) => ({ ...p!, [key]: e.target.value }))}
          className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-xs"
        />
      </div>
    );
    return (
      <div key={key}>
        <label className="block text-xs uppercase tracking-wider text-[#A39482] mb-1">{label}</label>
        <input
          type={type}
          value={String(val ?? "")}
          onChange={(e) => setEditing((p) => ({ ...p!, [key]: type === "number" ? (e.target.value === "" ? null : Number(e.target.value)) : e.target.value }))}
          className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-xs"
        />
      </div>
    );
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#A39482] mb-1">Manage</p>
          <h1 className="font-serif-luxury text-3xl text-[#302720]">Products</h1>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ ...EMPTY })}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#302720] text-[#F8F5EF] text-xs tracking-[0.14em] uppercase"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Edit / Add Form */}
      {editing && (
        <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-serif-luxury text-xl text-[#302720]">
              {editing.id ? "Edit Product" : "Add New Product"}
            </h2>
            <button type="button" onClick={() => setEditing(null)}><X className="w-5 h-5 text-[#A39482]" /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
            {field("name", "Product Name")}
            {field("product_code", "Product Code")}
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#A39482] mb-1">Category</label>
              <select
                value={editing.category_slug || "lawn"}
                onChange={(e) => setEditing((p) => ({ ...p!, category_slug: e.target.value }))}
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-xs"
              >
                {["lawn", "premium", "3-piece", "2-piece", "new-arrivals", "best-sellers"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#A39482] mb-1">Suit Type</label>
              <select
                value={editing.suit_type || "3-Piece"}
                onChange={(e) => setEditing((p) => ({ ...p!, suit_type: e.target.value as "2-Piece" | "3-Piece" }))}
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-xs"
              >
                <option>3-Piece</option>
                <option>2-Piece</option>
              </select>
            </div>
            {field("season", "Season")}
            {field("color", "Color")}
            {field("price_pkr", "Price (PKR)", "number")}
            {field("discount_price_pkr", "Discounted Price (PKR, leave blank if none)", "number")}
            {field("stock", "Stock Quantity", "number")}
            {field("shirt_fabric", "Shirt Fabric")}
            {field("shirt_dimensions", "Shirt Dimensions")}
            {field("trouser_fabric", "Trouser Fabric")}
            {field("dupatta_fabric", "Dupatta Fabric")}
            {field("embroidery_details", "Embroidery Details")}
            {field("print_details", "Print Details")}
            {field("collection_tag", "Collection Tag")}
          </div>

          <div className="mb-4">
            <label className="block text-xs uppercase tracking-wider text-[#A39482] mb-2">
              Product Images (Upload Photos or Paste URL)
            </label>
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-wider hover:bg-[#493b31]">
                <Upload className="w-3.5 h-3.5" />
                {uploadingImages ? "Uploading..." : "Upload Photos"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              <div className="flex flex-1 min-w-[220px] gap-2">
                <input
                  type="text"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Or paste image URL (https://...)"
                  className="flex-1 border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={addImageUrl}
                  className="px-4 py-2 border border-[#302720] text-xs uppercase tracking-wider hover:bg-[#302720] hover:text-[#F8F5EF]"
                >
                  Add URL
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              {(Array.isArray(editing.images) ? editing.images : []).map((img, idx) => (
                <div
                  key={idx}
                  className={`relative w-24 h-28 border overflow-hidden bg-[#F1E9DC] ${
                    idx === 0 ? "border-[#302720] ring-1 ring-[#302720]" : "border-[#D8C5A5]"
                  }`}
                >
                  <img src={img} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover object-top" />
                  <button
                    type="button"
                    aria-label="Remove image"
                    onClick={() => removeImageAt(idx)}
                    className="absolute top-1 right-1 w-5 h-5 bg-[#302720]/85 text-[#F8F5EF] flex items-center justify-center rounded-full"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  {idx === 0 ? (
                    <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 bg-[#182A1D] text-white px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                      <Pin className="w-2.5 h-2.5" /> Main
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => pinImageAsMain(idx)}
                      className="absolute bottom-1 left-1 inline-flex items-center gap-1 bg-[#302720]/90 hover:bg-[#302720] text-[#F8F5EF] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                    >
                      <Pin className="w-2.5 h-2.5" /> Pin Main
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div>
            {field("description", "Description", "textarea")}
          </div>
          <div className="flex flex-wrap gap-5 mt-4 mb-4">
            {field("is_new_arrival", "New Arrival", "checkbox")}
            {field("is_best_seller", "Best Seller", "checkbox")}
            {field("is_featured", "Featured", "checkbox")}
          </div>
          {error && <p className="text-xs text-red-700 mb-3">{error}</p>}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-[#302720] text-[#F8F5EF] text-xs tracking-[0.14em] uppercase disabled:opacity-50"
            >
              <Check className="w-4 h-4" /> {saving ? "Saving..." : "Save Product"}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="px-5 py-2.5 border border-[#D8C5A5] text-xs uppercase tracking-wider">
              Cancel
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#A39482]">Loading products...</p>
      ) : (
        <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F1E9DC] border-b border-[#D8C5A5]/50 text-[#A39482] text-left">
                <tr>
                  <th className="px-4 py-3 tracking-wider uppercase">Product</th>
                  <th className="px-4 py-3 tracking-wider uppercase">Category</th>
                  <th className="px-4 py-3 tracking-wider uppercase text-right">Price</th>
                  <th className="px-4 py-3 tracking-wider uppercase text-right">Stock</th>
                  <th className="px-4 py-3 tracking-wider uppercase">Flags</th>
                  <th className="px-4 py-3 tracking-wider uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8C5A5]/30">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F1E9DC]/40">
                    <td className="px-4 py-3">
                      <p className="font-medium">{p.name}</p>
                      <p className="text-[#A39482]">{p.product_code} · {p.suit_type}</p>
                    </td>
                    <td className="px-4 py-3">{p.category_slug}</td>
                    <td className="px-4 py-3 text-right">
                      <p>PKR {p.price_pkr.toLocaleString()}</p>
                      {p.discount_price_pkr && <p className="text-[#8C9583]">Sale: PKR {p.discount_price_pkr.toLocaleString()}</p>}
                    </td>
                    <td className="px-4 py-3 text-right">{p.stock}</td>
                    <td className="px-4 py-3 space-x-1">
                      {p.is_new_arrival && <span className="bg-[#8C9583] text-white px-1.5 py-0.5 text-[10px]">New</span>}
                      {p.is_best_seller && <span className="bg-[#302720] text-white px-1.5 py-0.5 text-[10px]">Best</span>}
                      {p.is_featured && <span className="bg-[#D8C5A5] text-[#302720] px-1.5 py-0.5 text-[10px]">Featured</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => setEditing({ ...p })} className="text-[#A39482] hover:text-[#302720]">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={deleting === p.id}
                          onClick={() => remove(p.id)}
                          className="text-red-400 hover:text-red-700 disabled:opacity-40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
