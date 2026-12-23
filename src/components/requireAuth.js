import { Navigate } from "react-router-dom";
import { getStoredUser, getToken } from "../apis/service";

// Where each role lands after login. Sessions saved before roles existed are couples.
export const homeFor = (user) => (user?.role === "admin" ? "/admin" : "/dashboard");

// <RequireAuth role="couple">: logged-out users go to /login, other roles to their own home.
function RequireAuth({ role, children }) {
  if (!getToken()) return <Navigate to="/login" replace />;

  const user = getStoredUser();
  if (role && (user?.role || "couple") !== role) return <Navigate to={homeFor(user)} replace />;

  return children;
}

export default RequireAuth;
