import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAdminAnalytics } from "@/lib/db";
import AdminShell from "@/components/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const analytics = await getAdminAnalytics();

  return (
    <AdminShell>
      <div className="mb-6">
        <p className="text-[11px] tracking-[0.2em] uppercase text-[#A39482] mb-1">Insights</p>
        <h1 className="font-serif-luxury text-3xl text-[#302720]">Analytics</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total Orders", value: analytics.totalOrders },
          { label: "Revenue (PKR)", value: `PKR ${analytics.totalRevenue.toLocaleString()}` },
          { label: "Pending", value: analytics.pendingOrders },
          { label: "Processing", value: analytics.processingOrders },
        ].map((s) => (
          <div key={s.label} className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-5">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#A39482] mb-1">{s.label}</p>
            <p className="font-serif-luxury text-3xl text-[#302720]">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-5">
        <h2 className="font-serif-luxury text-xl text-[#302720] mb-4">Top Selling Products</h2>
        {analytics.bestSelling.length === 0 ? (
          <p className="text-sm text-[#A39482]">No sales data yet. Place a test order to see analytics.</p>
        ) : (
          <table className="w-full text-xs">
            <thead className="border-b border-[#D8C5A5]/50 text-[#A39482] text-left">
              <tr>
                <th className="pb-2 tracking-wider uppercase">Product</th>
                <th className="pb-2 tracking-wider uppercase text-right">Units Sold</th>
                <th className="pb-2 tracking-wider uppercase text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8C5A5]/30">
              {analytics.bestSelling.map((p) => (
                <tr key={p.product_code}>
                  <td className="py-3 font-medium">{p.product_name}<br /><span className="text-[#A39482]">{p.product_code}</span></td>
                  <td className="py-3 text-right">{p.units_sold}</td>
                  <td className="py-3 text-right">PKR {Number(p.revenue).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminShell>
  );
}
