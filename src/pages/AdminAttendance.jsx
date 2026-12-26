import React, { useState, useEffect, useContext, useMemo } from "react";
import {
  Box,
  Paper,
  Typography,
  Tabs,
  Tab,
  Button,
  Chip,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  LinearProgress,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Tooltip,
  Snackbar,
  Divider,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import RefreshIcon from "@mui/icons-material/Refresh";
import DownloadIcon from "@mui/icons-material/Download";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import AccessTimeFilledIcon from "@mui/icons-material/AccessTimeFilled";
import GroupsIcon from "@mui/icons-material/Groups";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import VisibilityIcon from "@mui/icons-material/Visibility";
import SchoolIcon from "@mui/icons-material/School";
import AssessmentIcon from "@mui/icons-material/Assessment";
import HistoryIcon from "@mui/icons-material/History";
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import jsPDF from "jspdf";
import { UserContext } from "../context/UserContext";
import AttendanceRollCall from "../components/AttendanceRollCall";
import {
  fetchSchoolAttendanceSummary,
  deleteAttendanceRecord,
  getTodayDateString,
  getDateOffsetString,
  formatDisplayDate,
  downloadCSV,
} from "../services/attendanceService";

const TERMS = ["All", "Term 1", "Term 2", "Term 3"];

const STATUS_COLORS = {
  Present: "#2e7d32",
  Late: "#ef6c00",
  Excused: "#1565c0",
  Absent: "#d32f2f",
};

const getRateColor = (rate) => {
  if (rate >= 90) return "#2e7d32";
  if (rate >= 75) return "#ef6c00";
  return "#d32f2f";
};

const AdminAttendance = () => {
  const { user } = useContext(UserContext);
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from(new Set([currentYear - 1, currentYear, currentYear + 1, 2026, 2027])).sort((a, b) => b - a),
    [currentYear]
  );

  const [preset, setPreset] = useState("all"); // today | 7d | 30d | term | all | custom
  const [snapshotDate, setSnapshotDate] = useState(getTodayDateString);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [term, setTerm] = useState("All");
  const [year, setYear] = useState(currentYear);
  const [gradeFilter, setGradeFilter] = useState("All");

  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  // Quick Roll Call Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalGrade, setModalGrade] = useState("");
  const [modalDate, setModalDate] = useState(getTodayDateString);
  const [modalTerm, setModalTerm] = useState("Term 1");
  const [modalYear, setModalYear] = useState(currentYear);

  const [toast, setToast] = useState({ open: false, message: "", severity: "success" });

  const applyPreset = (p) => {
    setPreset(p);
    const today = getTodayDateString();
    if (p === "today") {
      setStartDate(today);
      setEndDate(today);
      setSnapshotDate(today);
      setTerm("All");
    } else if (p === "7d") {
      setStartDate(getDateOffsetString(-6));
      setEndDate(today);
      setTerm("All");
    } else if (p === "30d") {
      setStartDate(getDateOffsetString(-29));
      setEndDate(today);
      setTerm("All");
    } else if (p === "term") {
      setStartDate("");
      setEndDate("");
      if (term === "All") setTerm("Term 1");
    } else if (p === "all") {
      setStartDate("");
      setEndDate("");
      setTerm("All");
    }
  };

  const loadSummary = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchSchoolAttendanceSummary({
        date: snapshotDate,
        startDate: preset === "all" || preset === "term" ? "" : startDate,
        endDate: preset === "all" || preset === "term" ? "" : endDate,
        term: term === "All" ? "" : term,
        year: preset === "all" && term === "All" ? "" : year,
        grade: gradeFilter === "All" ? "" : gradeFilter,
      });
      setData(res);
    } catch (err) {
      console.error("Failed to fetch school attendance:", err);
      setError(err.response?.data?.message || "Failed to load whole-school attendance summary");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshotDate, startDate, endDate, term, year, gradeFilter, preset]);

  const openRollCall = (grade, date = snapshotDate, sTerm, sYear) => {
    setModalGrade(grade);
    setModalDate(date || getTodayDateString());
    setModalTerm(sTerm || (term !== "All" ? term : "Term 1"));
    setModalYear(sYear || year || currentYear);
    setModalOpen(true);
  };

  const handleDeleteRegister = async (session) => {
    if (!window.confirm(`Delete ${session.grade} attendance register for ${session.date}?`)) {
      return;
    }
    try {
      await deleteAttendanceRecord(session._id);
      setToast({ open: true, message: "Register deleted successfully", severity: "success" });
      loadSummary();
    } catch (err) {
      setToast({
        open: true,
        message: err.response?.data?.message || "Failed to delete register",
        severity: "error",
      });
    }
  };

  const handleExportSchoolCSV = () => {
    if (!data?.byGrade) return;
    const headers = [
      "Grade",
      "Enrolled Students",
      "Registers Recorded",
      "Total Attendances (P+L)",
      "Present",
      "Late",
      "Absent",
      "Excused",
      "Total Marks",
      "Attendance Rate (%)",
      "Today Status",
      "Today Rate (%)",
      "Last Marked Date",
    ];
    const rows = data.byGrade.map((g) => [
      g.grade,
      g.enrolledStudents,
      g.sessionsRecorded,
      g.totalAttendances,
      g.present,
      g.late,
      g.absent,
      g.excused,
      g.totalEntries,
      g.attendanceRate,
      g.todayMarked ? "Marked" : "Pending",
      g.todayMarked ? g.todayRate : "",
      g.lastMarkedDate || "",
    ]);
    // Totals row
    const t = data.totals;
    rows.push([
      "SCHOOL TOTAL",
      t.totalEnrolled,
      t.totalSessions,
      t.totalAttendances,
      t.totalPresent,
      t.totalLate,
      t.totalAbsent,
      t.totalExcused,
      t.totalEntries,
      t.overallRate,
      `${data.todaySnapshot.gradesMarked}/${data.todaySnapshot.totalActiveGrades} marked`,
      data.todaySnapshot.attendanceRate,
      snapshotDate,
    ]);
    downloadCSV(`school_attendance_${snapshotDate}.csv`, headers, rows);
  };

  const handleExportPDF = () => {
    if (!data) return;
    const doc = new jsPDF({ orientation: "landscape" });
    const t = data.totals;
    const today = data.todaySnapshot;

    // Header
    doc.setFillColor(21, 88, 9);
    doc.rect(0, 0, 297, 28, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("SCHOOL ATTENDANCE SUMMARY REPORT", 14, 13);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(
      `School: ${user?.schoolCode || "EduSphere"}  |  Generated: ${new Date().toLocaleDateString("en-GB")}  |  Snapshot: ${snapshotDate}`,
      14,
      21
    );

    // KPI Summary Line
    doc.setTextColor(33, 33, 33);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(
      `Total Attendances: ${t.totalAttendances}   |   Overall Rate: ${t.overallRate}%   |   Present: ${t.totalPresent}   |   Late: ${t.totalLate}   |   Absent: ${t.totalAbsent}   |   Excused: ${t.totalExcused}   |   Registers: ${t.totalSessions}`,
      14,
      38
    );
    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Today (${snapshotDate}): ${today.gradesMarked}/${today.totalActiveGrades} grades marked  |  Attended Today: ${today.totalAttendances}/${today.markedStudents} (${today.attendanceRate}%)`,
      14,
      45
    );

    // Table header
    const startY = 55;
    const cols = [14, 52, 78, 102, 132, 155, 178, 200, 224, 248, 272];
    const headers = [
      "Grade",
      "Enrolled",
      "Registers",
      "Total Att.",
      "Present",
      "Late",
      "Absent",
      "Excused",
      "Rate %",
      "Today",
      "Last Marked",
    ];
    doc.setFillColor(232, 245, 233);
    doc.rect(12, startY - 5, 273, 9, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    headers.forEach((h, i) => doc.text(h, cols[i], startY + 1));

    let y = startY + 10;
    doc.setFont("helvetica", "normal");
    data.byGrade.forEach((g) => {
      if (y > 188) {
        doc.addPage();
        y = 20;
      }
      doc.text(g.grade, cols[0], y);
      doc.text(String(g.enrolledStudents), cols[1], y);
      doc.text(String(g.sessionsRecorded), cols[2], y);
      doc.text(String(g.totalAttendances), cols[3], y);
      doc.text(String(g.present), cols[4], y);
      doc.text(String(g.late), cols[5], y);
      doc.text(String(g.absent), cols[6], y);
      doc.text(String(g.excused), cols[7], y);
      doc.text(`${g.attendanceRate}%`, cols[8], y);
      doc.text(g.todayMarked ? `${g.todayRate}%` : "Pending", cols[9], y);
      doc.text(g.lastMarkedDate || "—", cols[10], y);
      y += 7;
    });

    // Totals row
    doc.setFillColor(245, 245, 245);
    doc.rect(12, y - 4.5, 273, 8.5, "F");
    doc.setFont("helvetica", "bold");
    doc.text("TOTAL", cols[0], y + 1);
    doc.text(String(t.totalEnrolled), cols[1], y + 1);
    doc.text(String(t.totalSessions), cols[2], y + 1);
    doc.text(String(t.totalAttendances), cols[3], y + 1);
    doc.text(String(t.totalPresent), cols[4], y + 1);
    doc.text(String(t.totalLate), cols[5], y + 1);
    doc.text(String(t.totalAbsent), cols[6], y + 1);
    doc.text(String(t.totalExcused), cols[7], y + 1);
    doc.text(`${t.overallRate}%`, cols[8], y + 1);

    doc.save(`school_attendance_report_${snapshotDate}.pdf`);
  };

  const pieData = useMemo(() => {
    if (!data?.totals) return [];
    const t = data.totals;
    return [
      { name: "Present", value: t.totalPresent },
      { name: "Late", value: t.totalLate },
      { name: "Excused", value: t.totalExcused },
      { name: "Absent", value: t.totalAbsent },
    ].filter((x) => x.value > 0);
  }, [data]);

  const gradeChartData = useMemo(() => {
    if (!data?.byGrade) return [];
    return data.byGrade
      .filter((g) => g.enrolledStudents > 0 || g.sessionsRecorded > 0)
      .map((g) => ({
        grade: g.grade,
        rate: g.attendanceRate,
        totalAttendances: g.totalAttendances,
        present: g.present,
        absent: g.absent,
      }));
  }, [data]);

  const t = data?.totals || {
    totalEnrolled: 0,
    totalSessions: 0,
    totalSchoolDays: 0,
    totalEntries: 0,
    totalAttendances: 0,
    totalPresent: 0,
    totalAbsent: 0,
    totalLate: 0,
    totalExcused: 0,
    overallRate: 0,
    uniqueStudentsTracked: 0,
    perfectAttendanceCount: 0,
  };
  const today = data?.todaySnapshot || {
    gradesMarked: 0,
    totalActiveGrades: 0,
    markedStudents: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    totalAttendances: 0,
    attendanceRate: 0,
    unmarkedGrades: [],
  };

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto", pb: 5 }}>
      {/* Hero Header */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 },
          mb: 3,
          borderRadius: 3,
          color: "#fff",
          background: "linear-gradient(135deg, #0d3d07 0%, #155809 50%, #2e7d32 100%)",
          boxShadow: "0 10px 28px rgba(21,88,9,0.22)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.75 }}>
            <AssessmentIcon />
            <Typography variant="overline" sx={{ opacity: 0.9, fontWeight: 700, letterSpacing: 1.2 }}>
              Admin Command Center
            </Typography>
            {user?.schoolCode && (
              <Chip
                label={user.schoolCode}
                size="small"
                sx={{ bgcolor: "rgba(255,255,255,0.22)", color: "#fff", fontWeight: 700 }}
              />
            )}
          </Stack>
          <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.15 }}>
            Whole-School Attendance
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.6 }}>
            Track every grade live, view total school attendances, identify trends, and support absent learners.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button
            variant="contained"
            startIcon={<RefreshIcon />}
            onClick={loadSummary}
            sx={{
              bgcolor: "rgba(255,255,255,0.18)",
              color: "#fff",
              fontWeight: 700,
              "&:hover": { bgcolor: "rgba(255,255,255,0.28)" },
            }}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={handleExportSchoolCSV}
            disabled={!data}
            sx={{
              bgcolor: "rgba(255,255,255,0.18)",
              color: "#fff",
              fontWeight: 700,
              "&:hover": { bgcolor: "rgba(255,255,255,0.28)" },
            }}
          >
            Export CSV
          </Button>
          <Button
            variant="contained"
            startIcon={<PictureAsPdfIcon />}
            onClick={handleExportPDF}
            disabled={!data}
            sx={{
              bgcolor: "#fff",
              color: "#155809",
              fontWeight: 700,
              "&:hover": { bgcolor: "#e8f5e9" },
            }}
          >
            PDF Report
          </Button>
        </Stack>
      </Paper>

      {/* Filter Bar */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2.5,
          borderRadius: 2.5,
          border: "1px solid #e0e0e0",
          bgcolor: "#fff",
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          {/* Period Preset Pills */}
          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap alignItems="center">
            <Typography variant="caption" sx={{ fontWeight: 700, color: "#546e7a", mr: 0.5, textTransform: "uppercase" }}>
              Period:
            </Typography>
            {[
              { key: "today", label: "Today" },
              { key: "7d", label: "Last 7 Days" },
              { key: "30d", label: "Last 30 Days" },
              { key: "term", label: "By Term" },
              { key: "all", label: "All Time" },
              { key: "custom", label: "Custom" },
            ].map((p) => (
              <Chip
                key={p.key}
                label={p.label}
                clickable
                size="small"
                color={preset === p.key ? "success" : "default"}
                variant={preset === p.key ? "filled" : "outlined"}
                onClick={() => applyPreset(p.key)}
                sx={{ fontWeight: 700 }}
              />
            ))}
          </Stack>

          {/* Specific Filters */}
          <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap alignItems="center">
            <TextField
              size="small"
              type="date"
              label="Live Snapshot Date"
              value={snapshotDate}
              onChange={(e) => setSnapshotDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ width: 168 }}
            />
            {preset === "custom" && (
              <>
                <TextField
                  size="small"
                  type="date"
                  label="From"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ width: 150 }}
                />
                <TextField
                  size="small"
                  type="date"
                  label="To"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ width: 150 }}
                />
              </>
            )}
            <FormControl size="small" sx={{ minWidth: 110 }}>
              <InputLabel>Term</InputLabel>
              <Select
                value={term}
                label="Term"
                onChange={(e) => {
                  setTerm(e.target.value);
                  if (e.target.value !== "All" && preset === "all") setPreset("term");
                }}
              >
                {TERMS.map((tm) => (
                  <MenuItem key={tm} value={tm}>
                    {tm}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 96 }}>
              <InputLabel>Year</InputLabel>
              <Select value={year} label="Year" onChange={(e) => setYear(Number(e.target.value))}>
                {years.map((y) => (
                  <MenuItem key={y} value={y}>
                    {y}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 125 }}>
              <InputLabel>Grade</InputLabel>
              <Select value={gradeFilter} label="Grade" onChange={(e) => setGradeFilter(e.target.value)}>
                <MenuItem value="All">All Grades</MenuItem>
                {(data?.byGrade || []).map((g) => (
                  <MenuItem key={g.grade} value={g.grade}>
                    {g.grade}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </Box>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2.5 }}>
          {error}
        </Alert>
      )}

      {loading && !data ? (
        <Box sx={{ py: 10, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
          <CircularProgress color="success" size={44} />
          <Typography color="text.secondary">Loading school attendance command center...</Typography>
        </Box>
      ) : (
        <>
          {/* Headline KPI Cards */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(1, 1fr)",
                sm: "repeat(2, 1fr)",
                md: "repeat(3, 1fr)",
                lg: "repeat(6, 1fr)",
              },
              gap: 1.75,
              mb: 2.5,
            }}
          >
            <KpiCard
              title="Total Attendances"
              value={t.totalAttendances.toLocaleString()}
              sub={`${t.totalSessions} registers · ${t.totalSchoolDays} days`}
              color="#155809"
              highlight
              icon={<CheckCircleIcon />}
            />
            <KpiCard
              title="Overall Rate"
              value={`${t.overallRate}%`}
              sub={`${t.totalAttendances.toLocaleString()} / ${t.totalEntries.toLocaleString()} marks`}
              color={getRateColor(t.overallRate)}
              icon={<TrendingUpIcon />}
              progress={t.overallRate}
            />
            <KpiCard
              title="Total Present"
              value={t.totalPresent.toLocaleString()}
              sub="On-time arrivals"
              color="#2e7d32"
              icon={<CheckCircleIcon />}
            />
            <KpiCard
              title="Total Absent"
              value={t.totalAbsent.toLocaleString()}
              sub="Unexcused missed days"
              color="#d32f2f"
              icon={<CancelIcon />}
            />
            <KpiCard
              title="Late / Excused"
              value={`${t.totalLate.toLocaleString()} / ${t.totalExcused.toLocaleString()}`}
              sub={`${t.totalLate} late · ${t.totalExcused} excused`}
              color="#ef6c00"
              icon={<AccessTimeFilledIcon />}
            />
            <KpiCard
              title="Marked Today"
              value={`${today.gradesMarked} / ${today.totalActiveGrades}`}
              sub={`${today.totalAttendances} attended (${today.attendanceRate}%)`}
              color={today.unmarkedGrades.length === 0 && today.totalActiveGrades > 0 ? "#2e7d32" : "#1565c0"}
              icon={<FactCheckIcon />}
            />
          </Box>

          {/* Live Roll-Call Status Strip per Grade */}
          <Paper
            elevation={0}
            sx={{
              p: 2,
              mb: 2.5,
              borderRadius: 2.5,
              border: "1px solid #e0e0e0",
              bgcolor: "#fff",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 1,
                mb: 1.5,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <SchoolIcon color="success" />
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  Live Grade Roll-Call Status — {formatDisplayDate(snapshotDate)}
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary">
                Click any grade pill to view or take attendance
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {(data?.byGrade || []).map((g) => (
                <Tooltip
                  key={g.grade}
                  title={
                    g.todayMarked
                      ? `Marked by ${g.todayMarkedBy || "Staff"} · Present: ${g.todayPresent}, Late: ${g.todayLate}, Absent: ${g.todayAbsent}, Excused: ${g.todayExcused}`
                      : `Not marked yet for ${snapshotDate}. Click to take attendance.`
                  }
                >
                  <Chip
                    clickable
                    onClick={() => openRollCall(g.grade, snapshotDate)}
                    icon={g.todayMarked ? <CheckCircleIcon /> : <AccessTimeFilledIcon />}
                    label={
                      g.todayMarked
                        ? `${g.grade} · ${g.todayRate}% (${g.todayAttended}/${g.todayTotal})`
                        : `${g.grade} · Pending`
                    }
                    color={g.todayMarked ? "success" : "warning"}
                    variant={g.todayMarked ? "filled" : "outlined"}
                    sx={{
                      fontWeight: 700,
                      borderStyle: g.todayMarked ? "solid" : "dashed",
                      px: 0.5,
                    }}
                  />
                </Tooltip>
              ))}
            </Stack>
          </Paper>

          {/* Navigation Tabs */}
          <Paper
            elevation={0}
            sx={{ mb: 2.5, borderRadius: 2.5, border: "1px solid #e0e0e0", bgcolor: "#fff" }}
          >
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                px: 1,
                "& .MuiTab-root": { fontWeight: 700, textTransform: "none", minHeight: 52 },
              }}
            >
              <Tab icon={<AssessmentIcon />} iconPosition="start" label="Overview & Charts" />
              <Tab icon={<GroupsIcon />} iconPosition="start" label="By Grade Breakdown" />
              <Tab
                icon={<WarningAmberIcon />}
                iconPosition="start"
                label={`Watchlist & Stars (${data?.topAbsentees?.length || 0})`}
              />
              <Tab
                icon={<HistoryIcon />}
                iconPosition="start"
                label={`Register Log (${data?.recentSessions?.length || 0})`}
              />
            </Tabs>
          </Paper>

          {/* TAB 0: OVERVIEW & CHARTS */}
          {tab === 0 && (
            <Box>
              {/* Primary vs Junior Summary Split */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                  gap: 2,
                  mb: 2.5,
                }}
              >
                <DivisionCard
                  title="Primary School (Grades 1–6)"
                  stats={data?.primarySummary}
                  accent="#2e7d32"
                />
                <DivisionCard
                  title="Junior Secondary (Grades 7–9)"
                  stats={data?.juniorSummary}
                  accent="#1565c0"
                />
              </Box>

              {/* Charts Row 1: Daily Trend + Status Donut */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" },
                  gap: 2,
                  mb: 2.5,
                }}
              >
                <Paper
                  elevation={0}
                  sx={{ p: 2.5, borderRadius: 2.5, border: "1px solid #e0e0e0", bgcolor: "#fff" }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                    Daily School Attendance Trend
                  </Typography>
                  {data?.dailyTrend?.length > 0 ? (
                    <Box sx={{ width: "100%", height: 320 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={data.dailyTrend}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#eceff1" />
                          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                          <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 12 }} />
                          <YAxis
                            yAxisId="right"
                            orientation="right"
                            domain={[0, 100]}
                            tickFormatter={(v) => `${v}%`}
                            tick={{ fontSize: 12 }}
                          />
                          <RechartsTooltip />
                          <Legend />
                          <Bar yAxisId="left" dataKey="present" name="Present" stackId="a" fill="#2e7d32" />
                          <Bar yAxisId="left" dataKey="late" name="Late" stackId="a" fill="#ef6c00" />
                          <Bar yAxisId="left" dataKey="excused" name="Excused" stackId="a" fill="#1565c0" />
                          <Bar yAxisId="left" dataKey="absent" name="Absent" stackId="a" fill="#d32f2f" radius={[4, 4, 0, 0]} />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="attendanceRate"
                            name="Rate (%)"
                            stroke="#0d3d07"
                            strokeWidth={2.5}
                            dot={{ r: 3 }}
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </Box>
                  ) : (
                    <EmptyChartState text="No attendance data recorded for this period yet." />
                  )}
                </Paper>

                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: 2.5,
                    border: "1px solid #e0e0e0",
                    bgcolor: "#fff",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                    Status Distribution
                  </Typography>
                  {pieData.length > 0 ? (
                    <Box sx={{ width: "100%", height: 320, position: "relative" }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="47%"
                            innerRadius={62}
                            outerRadius={95}
                            paddingAngle={3}
                          >
                            {pieData.map((entry) => (
                              <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || "#607d8b"} />
                            ))}
                          </Pie>
                          <RechartsTooltip />
                          <Legend verticalAlign="bottom" />
                        </PieChart>
                      </ResponsiveContainer>
                      <Box
                        sx={{
                          position: "absolute",
                          top: "43%",
                          left: "50%",
                          transform: "translate(-50%, -50%)",
                          textAlign: "center",
                          pointerEvents: "none",
                        }}
                      >
                        <Typography variant="h5" sx={{ fontWeight: 800, color: "#155809", lineHeight: 1 }}>
                          {t.totalAttendances.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" sx={{ color: "#607d8b", fontWeight: 600 }}>
                          attended
                        </Typography>
                      </Box>
                    </Box>
                  ) : (
                    <EmptyChartState text="No status records yet." />
                  )}
                </Paper>
              </Box>

              {/* Charts Row 2: Grade-by-Grade Comparison */}
              <Paper
                elevation={0}
                sx={{ p: 2.5, borderRadius: 2.5, border: "1px solid #e0e0e0", bgcolor: "#fff" }}
              >
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                  Attendance Rate by Grade (Target: 90%)
                </Typography>
                {gradeChartData.length > 0 ? (
                  <Box sx={{ width: "100%", height: 320 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={gradeChartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#eceff1" />
                        <XAxis dataKey="grade" tick={{ fontSize: 12 }} />
                        <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12 }} />
                        <RechartsTooltip
                          formatter={(value, name) =>
                            name === "Attendance Rate" ? [`${value}%`, name] : [value, name]
                          }
                        />
                        <Legend />
                        <ReferenceLine y={90} stroke="#2e7d32" strokeDasharray="5 5" label={{ value: "90% Target", position: "insideTopRight", fill: "#2e7d32", fontSize: 11 }} />
                        <Bar dataKey="rate" name="Attendance Rate" radius={[6, 6, 0, 0]}>
                          {gradeChartData.map((entry) => (
                            <Cell key={entry.grade} fill={getRateColor(entry.rate)} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                ) : (
                  <EmptyChartState text="Start marking grades to compare attendance rates across the school." />
                )}
              </Paper>
            </Box>
          )}

          {/* TAB 1: BY GRADE BREAKDOWN TABLE */}
          {tab === 1 && (
            <Paper
              elevation={0}
              sx={{ borderRadius: 2.5, border: "1px solid #e0e0e0", bgcolor: "#fff", overflow: "hidden" }}
            >
              <Box
                sx={{
                  p: 2,
                  borderBottom: "1px solid #eceff1",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 1,
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Grade-by-Grade Attendance Totals
                </Typography>
                <Chip
                  icon={<EmojiEventsIcon />}
                  label={`${t.perfectAttendanceCount} students with 100% attendance`}
                  color="success"
                  variant="outlined"
                  sx={{ fontWeight: 700 }}
                />
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ "& th": { bgcolor: "#f5f7f8", fontWeight: 700, py: 1.4 } }}>
                      <TableCell>Grade</TableCell>
                      <TableCell align="center">Enrolled</TableCell>
                      <TableCell align="center">Registers</TableCell>
                      <TableCell align="center">Total Attendances</TableCell>
                      <TableCell align="center">Present</TableCell>
                      <TableCell align="center">Late</TableCell>
                      <TableCell align="center">Absent</TableCell>
                      <TableCell align="center">Excused</TableCell>
                      <TableCell sx={{ minWidth: 160 }}>Overall Rate</TableCell>
                      <TableCell align="center">Today ({snapshotDate.slice(5)})</TableCell>
                      <TableCell>Last Marked</TableCell>
                      <TableCell align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(data?.byGrade || []).map((g) => (
                      <TableRow key={g.grade} hover>
                        <TableCell sx={{ fontWeight: 700 }}>{g.grade}</TableCell>
                        <TableCell align="center">{g.enrolledStudents}</TableCell>
                        <TableCell align="center">{g.sessionsRecorded}</TableCell>
                        <TableCell align="center">
                          <Typography variant="body2" sx={{ fontWeight: 800, color: "#155809" }}>
                            {g.totalAttendances.toLocaleString()}
                          </Typography>
                        </TableCell>
                        <TableCell align="center" sx={{ color: "#2e7d32", fontWeight: 600 }}>
                          {g.present}
                        </TableCell>
                        <TableCell align="center" sx={{ color: "#ef6c00", fontWeight: 600 }}>
                          {g.late}
                        </TableCell>
                        <TableCell align="center" sx={{ color: "#d32f2f", fontWeight: 600 }}>
                          {g.absent}
                        </TableCell>
                        <TableCell align="center" sx={{ color: "#1565c0", fontWeight: 600 }}>
                          {g.excused}
                        </TableCell>
                        <TableCell>
                          {g.sessionsRecorded > 0 ? (
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                              <LinearProgress
                                variant="determinate"
                                value={g.attendanceRate}
                                sx={{
                                  flex: 1,
                                  height: 8,
                                  borderRadius: 4,
                                  bgcolor: "#eceff1",
                                  "& .MuiLinearProgress-bar": {
                                    bgcolor: getRateColor(g.attendanceRate),
                                    borderRadius: 4,
                                  },
                                }}
                              />
                              <Typography
                                variant="caption"
                                sx={{ fontWeight: 800, minWidth: 42, color: getRateColor(g.attendanceRate) }}
                              >
                                {g.attendanceRate}%
                              </Typography>
                            </Box>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              No records
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            size="small"
                            label={g.todayMarked ? `${g.todayRate}%` : "Pending"}
                            color={g.todayMarked ? "success" : "warning"}
                            variant={g.todayMarked ? "filled" : "outlined"}
                            sx={{ fontWeight: 700 }}
                          />
                        </TableCell>
                        <TableCell sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>
                          {g.lastMarkedDate ? formatDisplayDate(g.lastMarkedDate) : "—"}
                        </TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            startIcon={<VisibilityIcon />}
                            onClick={() => openRollCall(g.grade, snapshotDate)}
                          >
                            {g.todayMarked ? "View" : "Mark"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {/* Whole-School Totals Footer */}
                    <TableRow sx={{ bgcolor: "#e8f5e9", "& td": { fontWeight: 800, borderTop: "2px solid #2e7d32" } }}>
                      <TableCell>SCHOOL TOTAL</TableCell>
                      <TableCell align="center">{t.totalEnrolled}</TableCell>
                      <TableCell align="center">{t.totalSessions}</TableCell>
                      <TableCell align="center" sx={{ color: "#155809", fontSize: "1rem" }}>
                        {t.totalAttendances.toLocaleString()}
                      </TableCell>
                      <TableCell align="center" sx={{ color: "#2e7d32" }}>{t.totalPresent.toLocaleString()}</TableCell>
                      <TableCell align="center" sx={{ color: "#ef6c00" }}>{t.totalLate.toLocaleString()}</TableCell>
                      <TableCell align="center" sx={{ color: "#d32f2f" }}>{t.totalAbsent.toLocaleString()}</TableCell>
                      <TableCell align="center" sx={{ color: "#1565c0" }}>{t.totalExcused.toLocaleString()}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={`${t.overallRate}% Overall`}
                          sx={{ bgcolor: getRateColor(t.overallRate), color: "#fff", fontWeight: 800 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        {today.gradesMarked}/{today.totalActiveGrades}
                      </TableCell>
                      <TableCell colSpan={2}>{t.totalSchoolDays} school days</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}

          {/* TAB 2: WATCHLIST & PERFECT ATTENDANCE STARS */}
          {tab === 2 && (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", lg: "1.4fr 1fr" },
                gap: 2.5,
              }}
            >
              {/* Top Absentees */}
              <Paper
                elevation={0}
                sx={{ borderRadius: 2.5, border: "1px solid #e0e0e0", bgcolor: "#fff", overflow: "hidden" }}
              >
                <Box sx={{ p: 2, borderBottom: "1px solid #eceff1", display: "flex", alignItems: "center", gap: 1 }}>
                  <WarningAmberIcon color="error" />
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Students Needing Attention
                  </Typography>
                </Box>
                {data?.topAbsentees?.length > 0 ? (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ "& th": { bgcolor: "#fafafa", fontWeight: 700 } }}>
                          <TableCell>Student</TableCell>
                          <TableCell>Grade</TableCell>
                          <TableCell align="center">Attended</TableCell>
                          <TableCell align="center">Absent</TableCell>
                          <TableCell align="center">Late</TableCell>
                          <TableCell align="center">Rate</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {data.topAbsentees.map((s) => (
                          <TableRow key={s.studentId} hover>
                            <TableCell>
                              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                {s.name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {s.admissionNumber || "No ADM"}
                              </Typography>
                            </TableCell>
                            <TableCell>{s.grade}</TableCell>
                            <TableCell align="center">
                              {s.totalAttendances}/{s.totalSessions}
                            </TableCell>
                            <TableCell align="center">
                              <Chip size="small" label={s.absent} color={s.absent > 0 ? "error" : "default"} sx={{ fontWeight: 700 }} />
                            </TableCell>
                            <TableCell align="center" sx={{ color: "#ef6c00", fontWeight: 700 }}>
                              {s.late}
                            </TableCell>
                            <TableCell align="center">
                              <Chip
                                size="small"
                                label={`${s.attendanceRate}%`}
                                sx={{
                                  fontWeight: 700,
                                  bgcolor:
                                    s.attendanceRate >= 90
                                      ? "#e8f5e9"
                                      : s.attendanceRate >= 75
                                      ? "#fff3e0"
                                      : "#ffebee",
                                  color: getRateColor(s.attendanceRate),
                                }}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Box sx={{ p: 4, textAlign: "center", color: "text.secondary" }}>
                    <CheckCircleIcon sx={{ fontSize: 40, color: "#66bb6a", mb: 1 }} />
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      Zero absences or lateness recorded in this period!
                    </Typography>
                  </Box>
                )}
              </Paper>

              {/* Perfect Attendance Stars */}
              <Paper
                elevation={0}
                sx={{ borderRadius: 2.5, border: "1px solid #e0e0e0", bgcolor: "#fff", overflow: "hidden" }}
              >
                <Box sx={{ p: 2, borderBottom: "1px solid #eceff1", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <EmojiEventsIcon sx={{ color: "#f9a825" }} />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      Perfect Attendance (100%)
                    </Typography>
                  </Box>
                  <Chip size="small" label={`${t.perfectAttendanceCount} total`} color="success" sx={{ fontWeight: 700 }} />
                </Box>
                {data?.perfectAttendanceStudents?.length > 0 ? (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ "& th": { bgcolor: "#fafafa", fontWeight: 700 } }}>
                          <TableCell>Student</TableCell>
                          <TableCell>Grade</TableCell>
                          <TableCell align="center">Days Attended</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {data.perfectAttendanceStudents.map((s) => (
                          <TableRow key={s.studentId} hover>
                            <TableCell>
                              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                {s.name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {s.admissionNumber || "No ADM"}
                              </Typography>
                            </TableCell>
                            <TableCell>{s.grade}</TableCell>
                            <TableCell align="center">
                              <Chip
                                size="small"
                                label={`${s.totalAttendances} / ${s.totalSessions}`}
                                color="success"
                                sx={{ fontWeight: 700 }}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Box sx={{ p: 4, textAlign: "center", color: "text.secondary" }}>
                    <Typography variant="body2">
                      No perfect attendance streaks yet in this period.
                    </Typography>
                  </Box>
                )}
              </Paper>
            </Box>
          )}

          {/* TAB 3: REGISTER LOG */}
          {tab === 3 && (
            <Paper
              elevation={0}
              sx={{ borderRadius: 2.5, border: "1px solid #e0e0e0", bgcolor: "#fff", overflow: "hidden" }}
            >
              <Box sx={{ p: 2, borderBottom: "1px solid #eceff1" }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Submitted Class Registers
                </Typography>
              </Box>
              {data?.recentSessions?.length > 0 ? (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ "& th": { bgcolor: "#f5f7f8", fontWeight: 700, py: 1.3 } }}>
                        <TableCell>Date</TableCell>
                        <TableCell>Grade</TableCell>
                        <TableCell>Term / Year</TableCell>
                        <TableCell>Teacher</TableCell>
                        <TableCell align="center">Attended</TableCell>
                        <TableCell align="center">P / L / A / E</TableCell>
                        <TableCell align="center">Rate</TableCell>
                        <TableCell>Notes</TableCell>
                        <TableCell align="right">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {data.recentSessions.map((s) => {
                        const rate = s.summary?.attendanceRate ?? 0;
                        return (
                          <TableRow key={s._id} hover>
                            <TableCell sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                              {formatDisplayDate(s.date)}
                            </TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>{s.grade}</TableCell>
                            <TableCell>{s.term} {s.year}</TableCell>
                            <TableCell>{s.markedByName || "—"}</TableCell>
                            <TableCell align="center" sx={{ fontWeight: 700, color: "#155809" }}>
                              {s.summary?.totalAttendances ?? 0}/{s.summary?.totalStudents ?? 0}
                            </TableCell>
                            <TableCell align="center" sx={{ whiteSpace: "nowrap" }}>
                              <Typography component="span" variant="caption" sx={{ color: "#2e7d32", fontWeight: 700 }}>
                                {s.summary?.presentCount ?? 0}P
                              </Typography>
                              {" · "}
                              <Typography component="span" variant="caption" sx={{ color: "#ef6c00", fontWeight: 700 }}>
                                {s.summary?.lateCount ?? 0}L
                              </Typography>
                              {" · "}
                              <Typography component="span" variant="caption" sx={{ color: "#d32f2f", fontWeight: 700 }}>
                                {s.summary?.absentCount ?? 0}A
                              </Typography>
                              {" · "}
                              <Typography component="span" variant="caption" sx={{ color: "#1565c0", fontWeight: 700 }}>
                                {s.summary?.excusedCount ?? 0}E
                              </Typography>
                            </TableCell>
                            <TableCell align="center">
                              <Chip
                                size="small"
                                label={`${rate}%`}
                                sx={{
                                  fontWeight: 700,
                                  bgcolor: rate >= 90 ? "#e8f5e9" : rate >= 75 ? "#fff3e0" : "#ffebee",
                                  color: getRateColor(rate),
                                }}
                              />
                            </TableCell>
                            <TableCell sx={{ maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "text.secondary" }}>
                              {s.notes || "—"}
                            </TableCell>
                            <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                              <Tooltip title="View / Edit Register">
                                <IconButton
                                  size="small"
                                  color="success"
                                  onClick={() => openRollCall(s.grade, s.date, s.term, s.year)}
                                >
                                  <VisibilityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete Register">
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => handleDeleteRegister(s)}
                                >
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Box sx={{ p: 5, textAlign: "center", color: "text.secondary" }}>
                  No attendance registers submitted for this filter.
                </Box>
              )}
            </Paper>
          )}
        </>
      )}

      {/* Quick View / Take Roll Call Modal */}
      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
            <FactCheckIcon color="success" />
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              {modalGrade} Roll Call
            </Typography>
            <TextField
              size="small"
              type="date"
              value={modalDate}
              onChange={(e) => setModalDate(e.target.value)}
              inputProps={{ max: getTodayDateString() }}
              sx={{ width: 160 }}
            />
          </Box>
          <IconButton onClick={() => setModalOpen(false)}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2.5, bgcolor: "#fafafa" }}>
          {modalOpen && modalGrade && (
            <AttendanceRollCall
              grade={modalGrade}
              date={modalDate}
              term={modalTerm}
              year={modalYear}
              compact
              onSaved={() => {
                loadSummary();
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((x) => ({ ...x, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setToast((x) => ({ ...x, open: false }))}
          severity={toast.severity}
          variant="filled"
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

const KpiCard = ({ title, value, sub, color, icon, progress, highlight }) => (
  <Paper
    elevation={0}
    sx={{
      p: 2,
      borderRadius: 2.5,
      border: highlight ? `2px solid ${color}` : "1px solid #e0e0e0",
      borderTop: `4px solid ${color}`,
      bgcolor: highlight ? "#f1f8e9" : "#fff",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
    }}
  >
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.8 }}>
      <Typography variant="caption" sx={{ fontWeight: 700, color: "#546e7a", textTransform: "uppercase", letterSpacing: 0.4 }}>
        {title}
      </Typography>
      <Box sx={{ color, bgcolor: `${color}18`, p: 0.6, borderRadius: 1.5, display: "flex" }}>
        {icon}
      </Box>
    </Box>
    <Typography variant="h5" sx={{ fontWeight: 800, color: highlight ? color : "#1a202c", lineHeight: 1.15 }}>
      {value}
    </Typography>
    <Typography variant="caption" sx={{ color: "#607d8b", mt: 0.5 }}>
      {sub}
    </Typography>
    {typeof progress === "number" && (
      <LinearProgress
        variant="determinate"
        value={Math.min(100, Math.max(0, progress))}
        sx={{
          mt: 1,
          height: 6,
          borderRadius: 3,
          bgcolor: "#eceff1",
          "& .MuiLinearProgress-bar": { bgcolor: color, borderRadius: 3 },
        }}
      />
    )}
  </Paper>
);

const DivisionCard = ({ title, stats, accent }) => {
  const s = stats || {
    enrolledStudents: 0,
    sessionsRecorded: 0,
    totalAttendances: 0,
    present: 0,
    late: 0,
    absent: 0,
    excused: 0,
    attendanceRate: 0,
  };
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.25,
        borderRadius: 2.5,
        border: "1px solid #e0e0e0",
        borderLeft: `5px solid ${accent}`,
        bgcolor: "#fff",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#1a202c" }}>
          {title}
        </Typography>
        <Chip
          size="small"
          label={`${s.attendanceRate}%`}
          sx={{ bgcolor: accent, color: "#fff", fontWeight: 800 }}
        />
      </Box>
      <LinearProgress
        variant="determinate"
        value={Math.min(100, s.attendanceRate)}
        sx={{
          mb: 1.5,
          height: 8,
          borderRadius: 4,
          bgcolor: "#eceff1",
          "& .MuiLinearProgress-bar": { bgcolor: accent, borderRadius: 4 },
        }}
      />
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, fontSize: "0.84rem" }}>
        <span><strong>{s.totalAttendances.toLocaleString()}</strong> total attendances</span>
        <span style={{ color: "#2e7d32" }}><strong>{s.present}</strong> present</span>
        <span style={{ color: "#ef6c00" }}><strong>{s.late}</strong> late</span>
        <span style={{ color: "#d32f2f" }}><strong>{s.absent}</strong> absent</span>
        <span style={{ color: "#1565c0" }}><strong>{s.excused}</strong> excused</span>
        <span style={{ color: "#607d8b" }}><strong>{s.enrolledStudents}</strong> enrolled</span>
      </Box>
    </Paper>
  );
};

const EmptyChartState = ({ text }) => (
  <Box
    sx={{
      height: 260,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "text.secondary",
      bgcolor: "#fafafa",
      borderRadius: 2,
      border: "1px dashed #cfd8dc",
      textAlign: "center",
      px: 2,
    }}
  >
    <Typography variant="body2">{text}</Typography>
  </Box>
);

export default AdminAttendance;
