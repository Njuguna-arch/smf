import React, { useContext } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { UserContext } from "../context/UserContext";
import { useAppTheme } from "../context/ThemeContext";
import { getSidebarStyles } from "../theme";

const SuperAdminLayout = () => {
  const { user, logoutUser } = useContext(UserContext);
  const { tokens } = useAppTheme();
  const s = getSidebarStyles(tokens, false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate("/login");
  };

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        backgroundColor: tokens.canvas,
        fontFamily: "'Segoe UI', Roboto, Tahoma, Geneva, Verdana, sans-serif",
        transition: "background-color 0.25s ease",
      }}
    >
      <aside style={s.container}>
        <div style={s.brandBox}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={s.brandBadge}>E</span>
            <div>
              <div style={{ fontSize: "1.05rem", fontWeight: 800, color: tokens.textPrimary, lineHeight: 1.1 }}>
                EduSphere
              </div>
              <span style={s.roleTag}>Super Admin</span>
            </div>
          </div>
          {user && (
            <div
              style={{
                fontSize: "0.78rem",
                color: tokens.textSecondary,
                marginTop: "10px",
                padding: "6px 8px",
                borderRadius: "8px",
                backgroundColor: tokens.tintSoft,
                border: `1px solid ${tokens.tintBorder}`,
                wordBreak: "break-all",
                fontWeight: 600,
              }}
            >
              {user.email || user.name || "Administrator"}
            </div>
          )}
        </div>

        <nav style={{ flex: 1 }}>
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            <li>
              <NavLink
                to="/superadmin/dashboard"
                style={({ isActive }) => ({
                  ...s.link,
                  ...(isActive ? s.activeLink : {}),
                })}
              >
                Control Center
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/superadmin/settings"
                style={({ isActive }) => ({
                  ...s.link,
                  ...(isActive ? s.activeLink : {}),
                })}
              >
                Settings
              </NavLink>
            </li>
          </ul>
        </nav>

        <button onClick={handleLogout} style={s.logoutBtn}>
          Logout
        </button>
      </aside>

      <main style={{ flex: 1, padding: "1.75rem", backgroundColor: tokens.canvas, minWidth: 0, transition: "background-color 0.25s ease" }}>
        <Outlet />
      </main>
    </div>
  );
};

export default SuperAdminLayout;
