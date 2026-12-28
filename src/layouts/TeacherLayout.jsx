import React from "react";
import { Outlet } from "react-router-dom";
import { Box } from "@mui/material";
import TeacherSidebar from "../components/TeacherSidebar.jsx";
import { useAppTheme } from "../context/ThemeContext";

const TeacherLayout = () => {
  const { tokens } = useAppTheme();
  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: tokens.canvas, transition: "background-color 0.25s ease" }}>
      <Box sx={{ flexShrink: 0, display: "flex" }}>
        <TeacherSidebar />
      </Box>

      <Box sx={{ flex: 1, p: { xs: 1.5, md: 3 }, minWidth: 0, bgcolor: tokens.canvas, transition: "background-color 0.25s ease" }}>
        <Outlet />
      </Box>
    </Box>
  );
};

export default TeacherLayout;
