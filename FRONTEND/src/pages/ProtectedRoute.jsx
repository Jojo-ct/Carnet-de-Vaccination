import { Navigate } from "react-router-dom";


function ProtectedRoute({ children, role, roles }) {
  const accessToken = localStorage.getItem("accessToken");
  const restrictedToken = localStorage.getItem("restrictedToken");
  const userRole = localStorage.getItem("userRole");

  if (!accessToken && !restrictedToken) {
    return <Navigate to="/role_selection_page" replace />;
  }

  if (role && userRole !== role) {
    return <Navigate to="/" replace />;
  }

  if (roles && !roles.includes(userRole)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
