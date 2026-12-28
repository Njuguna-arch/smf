import React from "react";
import { Outlet, NavLink } from "react-router-dom";
import { useAppTheme } from "../context/ThemeContext";
import { getSidebarStyles } from "../theme";

const AdminLayout = () => {
  const { tokens } = useAppTheme();
  const s = getSidebarStyles(tokens, false);

  const navItems = [
    { label: "Dashboard", path: "/admin/dashboard" },
    { label: "Attendance", path: "/admin/attendance" },
    { label: "Fee Management", path: "/admin/fees" },
    { label: "Students", path: "/admin/students" },
    { label: "Teachers & Admins", path: "/admin/staff" },
    { label: "Announcements", path: "/admin/announcements" },
    { label: "Sentbox", path: "/admin/sentbox" },
    { label: "Settings", path: "/admin/settings" },
  ];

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
              <span style={s.roleTag}>Admin Portal</span>
            </div>
          </div>
        </div>

        <nav style={{ flex: 1 }}>
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {navItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  style={({ isActive }) => ({
                    ...s.link,
                    ...(isActive ? s.activeLink : {}),
                  })}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <main style={{ flex: 1, padding: "1.75rem", backgroundColor: tokens.canvas, minWidth: 0, transition: "background-color 0.25s ease" }}>
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
