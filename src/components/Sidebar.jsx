import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import { getPhotoUrl, DEFAULT_AVATAR } from "../config";
import { useAppTheme } from "../context/ThemeContext";
import { getSidebarStyles } from "../theme";

const Sidebar = () => {
  const user = JSON.parse(localStorage.getItem("user"));
  const [collapsed, setCollapsed] = useState(false);
  const { tokens } = useAppTheme();
  const s = getSidebarStyles(tokens, collapsed);

  const navItems = [
    { label: "Profile", path: "profile" },
    { label: "Attendance", path: "attendance" },
    { label: "Fees", path: "fees" },
    { label: "Quizzes", path: "quizzes" },
    { label: "Exam Results", path: "exam-results" },
    { label: "Videos", path: "videos" },
    { label: "Discipline", path: "discipline" },
    { label: "Announcements", path: "announcements" },
    { label: "Settings", path: "settings" },
  ];

  const photoSrc = getPhotoUrl(user?.photoUrl);

  return (
    <aside style={s.container}>
      <div style={s.brandBox}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "flex-start",
            gap: "10px",
          }}
        >
          <span style={s.brandBadge}>E</span>
          {!collapsed && (
            <div>
              <div style={{ fontSize: "1.05rem", fontWeight: 800, color: tokens.textPrimary, lineHeight: 1.1 }}>
                EduSphere
              </div>
              <span style={s.roleTag}>Student Portal</span>
            </div>
          )}
        </div>
      </div>

      <div style={s.toggleBtn} onClick={() => setCollapsed(!collapsed)}>
        {collapsed ? ">>" : "<<"}
      </div>

      {user && !collapsed && (
        <div
          style={{
            textAlign: "center",
            marginBottom: "1rem",
            padding: "0.85rem 0.5rem",
            borderRadius: "12px",
            backgroundColor: tokens.tintSoft,
            border: `1px solid ${tokens.tintBorder}`,
          }}
        >
          <img
            src={photoSrc}
            alt={user.name || "Student"}
            crossOrigin="anonymous"
            style={{
              width: "76px",
              height: "76px",
              borderRadius: "50%",
              objectFit: "cover",
              margin: "0 auto 0.5rem",
              display: "block",
              border: `3px solid ${tokens.primary}`,
            }}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = DEFAULT_AVATAR;
            }}
          />
          <div style={{ fontWeight: 700, fontSize: "0.9rem", color: tokens.textPrimary }}>
            {user.name}
          </div>
          {user.grade && (
            <div style={{ fontSize: "0.75rem", fontWeight: 600, color: tokens.primaryDeep, marginTop: "2px" }}>
              {user.grade}
            </div>
          )}
        </div>
      )}

      <nav style={{ flex: 1 }}>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={`/student/${item.path}`}
            title={item.label}
            style={({ isActive }) => ({
              ...s.link,
              justifyContent: collapsed ? "center" : "flex-start",
              padding: collapsed ? "0.65rem 0.4rem" : "0.62rem 0.9rem",
              ...(isActive ? s.activeLink : {}),
            })}
          >
            {collapsed ? item.label[0] : item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
