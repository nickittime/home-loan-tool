import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <nav aria-label="Footer">
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/login">Sign in</Link>
        <Link href="/login">Partner login</Link>
        <Link href="/admin">Admin</Link>
      </nav>
      <p>All figures computed here are estimates. A lender decides its own terms.</p>
    </footer>
  );
}
