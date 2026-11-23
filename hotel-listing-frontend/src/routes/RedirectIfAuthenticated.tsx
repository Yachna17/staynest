import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getHomePath } from "../utils/getHomePath";

export default function RedirectIfAuthenticated() {
  const { user } = useAuth();
  const location = useLocation();

  if (user) {
    const from = location.state?.from as string | undefined;

    // Only travelers can book, so a manager who logs in here still goes to their dashboard.
    if (from && user.role === "traveler") {
      // pass the booking along so ReserveCard can pre-fill
      return (
        <Navigate
          to={from}
          replace
          state={{ booking: location.state?.booking }}
        />
      );
    }
    return <Navigate to={getHomePath(user.role)} replace />;
  }

  return <Outlet />;
}
