import { login, logout } from "@/app/actions";

function MountainIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M1 20 L8.5 7 L13 14 L16 9.5 L23 20 Z" fill="#1F4D2B" />
      <path d="M8.5 7 L11 11.2 L9.2 10.4 L7.4 12.6 Z" fill="#8BC34A" />
    </svg>
  );
}

export default function Nav({ session }) {
  const initial = session?.user?.name?.charAt(0)?.toUpperCase() || "?";
  return (
    <nav className="navbar">
      <a href="/" className="brand">
        <MountainIcon />
        OutLand
      </a>
      <div className="nav-right">
        {session?.user ? (
          <>
            {session.user.image ? (
              <img className="avatar" src={session.user.image} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span className="avatar">{initial}</span>
            )}
            <a href="/?view=mine" className="user-name" title="View my adventures">
              {session.user.name}
            </a>
            <form action={logout}>
              <button type="submit" className="btn-outline">Sign out</button>
            </form>
          </>
        ) : (
          <form action={login}>
            <button type="submit">Sign in</button>
          </form>
        )}
      </div>
    </nav>
  );
}