import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="mx-auto mt-10 max-w-md text-center">
      <h1 className="text-lg font-semibold">Page not found</h1>
      <p className="mt-1 text-sm text-steel-600">That address does not exist.</p>
      <Link to="/" className="mt-3 inline-block text-sm font-semibold text-action underline">Back to the warehouse map</Link>
    </div>
  );
}
