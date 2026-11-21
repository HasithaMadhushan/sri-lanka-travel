import { requireStaff } from "@/lib/auth";
import { changePassword, updateProfile } from "./actions";

const messages = {
  "invalid-name": "Enter a name between 2 and 120 characters.",
  "invalid-password": "Enter a different password of 16 to 128 characters and repeat it in the confirmation field.",
  "rate-limited": "Too many attempts. Please try again later.",
  "current-password": "Check your current password and try again.",
  "profile-saved": "Profile saved.",
};

export default async function Profile({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const [user, { result }] = await Promise.all([requireStaff(), searchParams]);
  const message = result && Object.hasOwn(messages, result) ? messages[result as keyof typeof messages] : undefined;
  return <main className="admin-content">
    <h1>Profile and settings</h1>
    {message && <p role={result?.endsWith("-saved") ? "status" : "alert"}>{message}</p>}
    <section>
      <h2>Account details</h2>
      <p className="mb-4">{user.email} · {user.role === "ADMIN" ? "Administrator" : "Staff"}</p>
      <form action={updateProfile} className="filter-bar">
        <label>Name<input name="name" required minLength={2} maxLength={120} defaultValue={user.name} autoComplete="name" /></label>
        <button className="button-solid">Save profile</button>
      </form>
    </section>
    <section>
      <h2>Change password</h2>
      <form action={changePassword} className="filter-bar">
        <label>Current password<input required type="password" name="currentPassword" autoComplete="current-password" maxLength={128} /></label>
        <label>New password<input required type="password" name="password" autoComplete="new-password" minLength={16} maxLength={128} /></label>
        <label>Confirm new password<input required type="password" name="confirmation" autoComplete="new-password" minLength={16} maxLength={128} /></label>
        <button className="button-solid">Change password</button>
      </form>
    </section>
  </main>;
}
