import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="card narrow">
      <h1>Page not found</h1>
      <Link className="btn btn-primary" href="/">Go to the home page</Link>
    </section>
  );
}
