import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAdminAnalytics } from "@/lib/db";
import AdminShell from "@/components/AdminShell";

export const dynamic = "force-dynamic";

const ACTION_LABELS: Record<string, string> = {
  pageview: "Visited Page",
  product_view: "Viewed Product",
  add_to_cart: "Added to Bag",
  wishlist: "Saved to Wishlist",
  checkout_start: "Started Checkout",
};

export default async function AdminAnalyticsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin");
  const analytics = await getAdminAnalytics();
  const vs = analytics.visitorStats;

  return (
    <AdminShell>
      <div className="mb-6">
        <p className="text-[11px] tracking-[0.2em] uppercase text-[#A39482] mb-1">Insights</p>
        <h1 className="font-serif-luxury text-3xl text-[#302720]">Sales &amp; Visitor Analytics</h1>
      </div>

      {/* Sales Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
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

      {/* Visitor & Interest Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {[
          { label: "Unique Visitors", value: vs.uniqueVisitors },
          { label: "Today Visitors", value: vs.todayVisitors },
          { label: "Total Page Views", value: vs.totalPageViews },
          { label: "Add-to-Cart Interest", value: vs.totalCartInterests },
          { label: "Wishlist Saves", value: vs.totalWishlistInterests },
        ].map((s) => (
          <div key={s.label} className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-4">
            <p className="text-[10px] tracking-[0.16em] uppercase text-[#A39482] mb-1">{s.label}</p>
            <p className="font-serif-luxury text-2xl text-[#302720]">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Most Interested Products */}
        <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-5">
          <h2 className="font-serif-luxury text-xl text-[#302720] mb-4">Most Interested Products</h2>
          {analytics.topInterestedProducts.length === 0 ? (
            <p className="text-sm text-[#A39482]">No visitor interest recorded yet.</p>
          ) : (
            <table className="w-full text-xs">
              <thead className="border-b border-[#D8C5A5]/50 text-[#A39482] text-left">
                <tr>
                  <th className="pb-2 tracking-wider uppercase">Product</th>
                  <th className="pb-2 tracking-wider uppercase text-right">Views</th>
                  <th className="pb-2 tracking-wider uppercase text-right">Bag</th>
                  <th className="pb-2 tracking-wider uppercase text-right">Wish</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8C5A5]/30">
                {analytics.topInterestedProducts.map((p) => (
                  <tr key={p.product_slug || p.product_name}>
                    <td className="py-2.5 font-medium">{p.product_name}</td>
                    <td className="py-2.5 text-right">{p.views}</td>
                    <td className="py-2.5 text-right font-semibold text-[#302720]">{p.add_to_carts}</td>
                    <td className="py-2.5 text-right">{p.wishlists}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Top Visited Pages */}
        <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-5">
          <h2 className="font-serif-luxury text-xl text-[#302720] mb-4">Most Visited Pages</h2>
          {analytics.topPages.length === 0 ? (
            <p className="text-sm text-[#A39482]">No page views recorded yet.</p>
          ) : (
            <table className="w-full text-xs">
              <thead className="border-b border-[#D8C5A5]/50 text-[#A39482] text-left">
                <tr>
                  <th className="pb-2 tracking-wider uppercase">Page Path</th>
                  <th className="pb-2 tracking-wider uppercase text-right">Views</th>
                  <th className="pb-2 tracking-wider uppercase text-right">Unique Users</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8C5A5]/30">
                {analytics.topPages.map((pg) => (
                  <tr key={pg.path}>
                    <td className="py-2.5 font-medium">{pg.path}</td>
                    <td className="py-2.5 text-right">{pg.views}</td>
                    <td className="py-2.5 text-right">{pg.unique_visitors}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Recent Visitor Interest Activity */}
      <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-5 mb-8">
        <h2 className="font-serif-luxury text-xl text-[#302720] mb-4">Recent Visitor Activity</h2>
        {analytics.recentActivity.length === 0 ? (
          <p className="text-sm text-[#A39482]">No visitor activity recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-[#D8C5A5]/50 text-[#A39482] text-left">
                <tr>
                  <th className="pb-2 tracking-wider uppercase">Visitor</th>
                  <th className="pb-2 tracking-wider uppercase">Action</th>
                  <th className="pb-2 tracking-wider uppercase">Page / Product</th>
                  <th className="pb-2 tracking-wider uppercase">Device</th>
                  <th className="pb-2 tracking-wider uppercase text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8C5A5]/30">
                {analytics.recentActivity.map((act, idx) => (
                  <tr key={act.visitor_id + act.created_at + idx}>
                    <td className="py-2.5 font-mono text-[11px] text-[#A39482]">#{act.visitor_id.slice(0, 6)}</td>
                    <td className="py-2.5 font-medium">{ACTION_LABELS[act.event_type] || act.event_type}</td>
                    <td className="py-2.5">{act.product_name || act.path}</td>
                    <td className="py-2.5 text-[#A39482]">{act.device_type}</td>
                    <td className="py-2.5 text-right text-[#A39482]">{act.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Top Selling Products */}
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
