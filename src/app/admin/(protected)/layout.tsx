import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { SignOutButton } from "./sign-out-button";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <Link href="/admin" className="admin-brand">Travel management</Link>
      <nav aria-label="Admin navigation"><Link href="/admin">Overview</Link><Link href="/admin/inquiries">Booking inquiries</Link><Link href="/admin/customers">Customers</Link><Link href="/admin/profile">Profile and settings</Link>{user.role === "ADMIN" && <>
        <Link href="/admin/catalog/destinations">Destinations</Link><Link href="/admin/catalog/tours">Tours</Link><Link href="/admin/catalog/experiences">Experiences</Link>
        <Link href="/admin/guides">Travel guides</Link>
        <Link href="/admin/gallery">Gallery</Link>
        <Link href="/admin/testimonials">Testimonials</Link>
        <Link href="/admin/settings">Website content</Link>
        <Link href="/admin/seo">SEO management</Link>
        <Link href="/admin/users">Dashboard users</Link>
      </>}</nav>
      <div className="admin-sidebar-bottom"><span>{user.name}</span><SignOutButton /><Link href="/">View website</Link></div>
    </aside>
    {children}
  </div>;
}
