import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';

/**
 * Boundary for route-level failures, including lazy chunk load errors.
 * Never renders raw stack traces or internals to the user.
 */
export const RouteError: React.FC = () => {
  const error = useRouteError();

  const title = isRouteErrorResponse(error) && error.status === 404
    ? 'Page not found'
    : 'Something went wrong';

  const detail = isRouteErrorResponse(error)
    ? (error.statusText || 'The requested page could not be loaded.')
    : 'This page could not be loaded. Please try again.';

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="text-2xl font-semibold text-[#1F2937]">{title}</h1>
      <p className="mt-2 text-sm text-[#6B7280]">{detail}</p>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-[#059669] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#047857] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:ring-offset-2"
      >
        Back to home
      </Link>
    </div>
  );
};

export default RouteError;
