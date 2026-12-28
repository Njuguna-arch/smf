import React from "react";
import Sidebar from "../components/Sidebar";
import { Outlet } from "react-router-dom";
import { useAppTheme } from "../context/ThemeContext";

const StudentLayout = () => {
  const { tokens } = useAppTheme();
  return (
    <div style={{ display: "flex", minHeight: "100vh", backgroundColor: tokens.canvas, transition: "background-color 0.25s ease" }}>
      <Sidebar />
      <main style={{ flex: 1, padding: "1.25rem", backgroundColor: tokens.canvas, minWidth: 0, transition: "background-color 0.25s ease" }}>
        <Outlet />
      </main>
    </div>
  );
};

export default StudentLayout;
