import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAdminAnalytics, getOrders } from "@/lib/db";
import AdminShell from "@/components/AdminShell";

export const dynamic = "force-dynamic";

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-5">
      <p className="text-[11px] tracking-[0.18em] uppercase text-[#A39482] mb-1">{label}</p>
      <p className="font-serif-luxury text-3xl text-[#302720]">{value}</p>
      {sub && <p className="text-xs text-[#A39482] mt-1">{sub}</p>}
    </div>
  );
}

export default async function AdminDashboardPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const analytics = await getAdminAnalytics();
  const recentOrders = (await getOrders()).slice(0, 10);

  return (
    <AdminShell>
      <div className="mb-6">
        <p className="text-[11px] tracking-[0.2em] uppercase text-[#A39482] mb-1">Overview</p>
        <h1 className="font-serif-luxury text-3xl text-[#302720]">Dashboard</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Orders" value={analytics.totalOrders} sub={`Excluding cancelled (${analytics.cancelledOrders} cancelled)`} />
        <StatCard label="Total Revenue" value={`PKR ${analytics.totalRevenue.toLocaleString()}`} sub="Excluding cancelled & returned" />
        <StatCard label="Pending Orders" value={analytics.pendingOrders} sub="Awaiting confirmation" />
        <StatCard label="Processing" value={analytics.processingOrders} sub="Quality check & packing" />
      </div>

      {/* Best Selling Products */}
      {analytics.bestSelling.length > 0 && (
        <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-5 mb-8">
          <h2 className="font-serif-luxury text-xl text-[#302720] mb-4">Best Selling Products</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D8C5A5]/50 text-[#A39482] text-left">
                  <th className="pb-2 tracking-wider uppercase">Product</th>
                  <th className="pb-2 tracking-wider uppercase text-right">Units Sold</th>
                  <th className="pb-2 tracking-wider uppercase text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8C5A5]/30">
                {analytics.bestSelling.map((p) => (
                  <tr key={p.product_code}>
                    <td className="py-2.5">
                      <p className="font-medium">{p.product_name}</p>
                      <p className="text-[#A39482]">{p.product_code}</p>
                    </td>
                    <td className="py-2.5 text-right">{p.units_sold}</td>
                    <td className="py-2.5 text-right">PKR {Number(p.revenue).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent Orders */}
      <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif-luxury text-xl text-[#302720]">Recent Orders</h2>
          <a href="/admin/orders" className="text-xs text-[#A39482] hover:text-[#302720] underline">View All</a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#D8C5A5]/50 text-[#A39482] text-left">
                <th className="pb-2 tracking-wider uppercase">Order #</th>
                <th className="pb-2 tracking-wider uppercase">Customer</th>
                <th className="pb-2 tracking-wider uppercase">City</th>
                <th className="pb-2 tracking-wider uppercase text-right">Total</th>
                <th className="pb-2 tracking-wider uppercase text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8C5A5]/30">
              {recentOrders.length === 0 && (
                <tr><td colSpan={5} className="py-6 text-center text-[#A39482]">No orders yet.</td></tr>
              )}
              {recentOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-2.5 font-medium">{o.order_number}</td>
                  <td className="py-2.5">{o.customer_name}<br /><span className="text-[#A39482]">{o.phone}</span></td>
                  <td className="py-2.5">{o.city}</td>
                  <td className="py-2.5 text-right">PKR {Number(o.total_pkr).toLocaleString()}</td>
                  <td className="py-2.5 text-right">
                    <span className="inline-block px-2 py-0.5 bg-[#302720] text-[#F8F5EF] text-[10px] uppercase tracking-wider">{o.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
