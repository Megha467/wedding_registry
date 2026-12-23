import { useNavigate } from "react-router-dom";
import { clearSession, getStoredUser } from "../apis/service";
import '../styles/coupleDashboard/styles.css';

// Placeholder until the admin dashboard (signups, analytics, access management) is built.
function AdminDashboard() {
  const navigate = useNavigate();
  const user = getStoredUser();

  const logout = () => {
    clearSession();
    navigate("/login");
  };

  return (
    <div className="container dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1>🛡️ Admin</h1>
          <p className="dashboard-subtitle">{user?.email}</p>
        </div>
        <button className="logout-btn" onClick={logout}>
          Logout
        </button>
      </div>

      <div className="dashboard-card">
        <h2>Admin dashboard</h2>
        <p className="muted">
          Couple signups, usage analytics and access management are coming soon.
        </p>
      </div>
    </div>
  );
}

export default AdminDashboard;
