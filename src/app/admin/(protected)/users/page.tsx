import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { changeDashboardAccess, createDashboardUser } from "./actions";

const feedback = {
  created: "Dashboard account created.",
  updated: "Account access updated. The account must sign in again.",
  unchanged: "Account access was already set to those values.",
  invalid: "Check the name, email, role and password requirements.",
  duplicate: "There is already an account with that email address.",
  self: "You can manage your own password in Profile and settings.",
  missing: "That account no longer exists.",
};

export default async function DashboardUsers({ searchParams }: { searchParams: Promise<{ q?: string; result?: string }> }) {
  const [actor, { q, result }] = await Promise.all([requireStaff(true), searchParams]);
  const query = typeof q === "string" ? q.trim().slice(0, 120) : "";
  const users = await database().user.findMany({
    where: query ? { OR: [
      { name: { contains: query, mode: "insensitive" } },
      { email: { contains: query, mode: "insensitive" } },
    ] } : undefined,
    orderBy: [{ name: "asc" }, { email: "asc" }],
    select: { id: true, name: true, email: true, role: true, active: true },
    take: 101,
  });
  const message = result && Object.hasOwn(feedback, result) ? feedback[result as keyof typeof feedback] : undefined;

  return <main className="admin-content">
    <h1>Dashboard users</h1>
    {message && <p role={["created", "updated", "unchanged"].includes(result || "") ? "status" : "alert"}>{message}</p>}
    <section>
      <h2>Manage access</h2>
      <form className="filter-bar" method="get">
        <label>Search by name or email<input name="q" defaultValue={query} /></label>
        <button className="button-solid">Search</button>
      </form>
      {users.length ? <ul className="grid gap-4">{users.slice(0, 100).map((user) => <li key={user.id} className="border-b border-stone-200 pb-4">
        <p><strong>{user.name}</strong> · {user.email}</p>
        {user.id === actor.id ? <p>Administrator · Your account</p> : <form action={changeDashboardAccess} className="filter-bar mb-0">
          <input type="hidden" name="id" value={user.id} />
          <label>Role<select name="role" defaultValue={user.role}><option value="STAFF">Staff</option><option value="ADMIN">Administrator</option></select></label>
          <label>Access<select name="active" defaultValue={user.active ? "yes" : "no"}><option value="yes">Active</option><option value="no">Inactive</option></select></label>
          <button className="button-solid" aria-label={`Save access for ${user.name}`}>Save access</button>
        </form>}
      </li>)}</ul> : <p>No accounts match that search.</p>}
      {users.length > 100 && <p>Refine the search to find more accounts.</p>}
    </section>
    <form className="admin-editor" action={createDashboardUser}>
      <section>
        <h2>Create account</h2>
        <label>Name<input name="name" required minLength={2} maxLength={120} /></label>
        <label>Email<input name="email" type="email" required maxLength={254} /></label>
        <label>Initial password<input name="password" type="password" required minLength={16} maxLength={128} autoComplete="new-password" /></label>
        <label>Role<select name="role" defaultValue="STAFF"><option value="STAFF">Staff</option><option value="ADMIN">Administrator</option></select></label>
        <button className="button-solid justify-self-start">Create dashboard account</button>
      </section>
    </form>
  </main>;
}
