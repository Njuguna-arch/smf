import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAppTheme } from "../context/ThemeContext";
import { getSidebarStyles } from "../theme";

const TeacherSidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { tokens } = useAppTheme();
  const s = getSidebarStyles(tokens, collapsed);

  const navItems = [
    { label: "Dashboard", path: "" },
    { label: "Attendance", path: "attendance" },
    { label: "Exams", path: "exams" },
    { label: "Discipline", path: "discipline" },
    { label: "Upload Video", path: "videos/upload" },
    { label: "Add Quiz", path: "quizzes/add" },
    { label: "Completed Quizzes", path: "quizzes" },
    { label: "Settings", path: "settings" },
  ];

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
              <span style={s.roleTag}>Teacher Portal</span>
            </div>
          )}
        </div>
      </div>

      <div style={s.toggleBtn} onClick={() => setCollapsed(!collapsed)}>
        {collapsed ? ">>" : "<<"}
      </div>

      <nav style={{ flex: 1 }}>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={`/teacher/${item.path}`}
            end={item.path === "" || item.path === "quizzes"}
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

export default TeacherSidebar;
