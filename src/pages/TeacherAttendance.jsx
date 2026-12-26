import React, { useState, useEffect, useContext, useMemo } from "react";
import {
  Box,
  Paper,
  Typography,
  Tabs,
  Tab,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
  Chip,
  Stack,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  CircularProgress,
  Alert,
  LinearProgress,
} from "@mui/material";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import HistoryIcon from "@mui/icons-material/History";
import TodayIcon from "@mui/icons-material/Today";
import EditIcon from "@mui/icons-material/Edit";
import DownloadIcon from "@mui/icons-material/Download";
import LockIcon from "@mui/icons-material/Lock";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import GroupsIcon from "@mui/icons-material/Groups";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { UserContext } from "../context/UserContext";
import AttendanceRollCall from "../components/AttendanceRollCall";
import {
  fetchAttendanceGrades,
  fetchAttendanceHistory,
  getTodayDateString,
  getDateOffsetString,
  formatDisplayDate,
  downloadCSV,
} from "../services/attendanceService";

const TERMS = ["Term 1", "Term 2", "Term 3"];

const normalizeGradeLabel = (raw) => {
  const trimmed = String(raw || "").replace(/\s+/g, " ").trim();
  if (!trimmed || trimmed.toLowerCase() === "null" || trimmed.toLowerCase() === "undefined") {
    return "";
  }
  const clean = trimmed.replace(/^grade\s*/i, "").trim();
  return clean ? `Grade ${clean}` : "";
};

const getRateColor = (rate) => {
  if (rate >= 90) return "#2e7d32";
  if (rate >= 75) return "#ef6c00";
  return "#d32f2f";
};

const TeacherAttendance = () => {
  const { user } = useContext(UserContext);
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () =>
      Array.from(
        new Set([currentYear - 1, currentYear, currentYear + 1, 2026, 2027])
      ).sort((a, b) => b - a),
    [currentYear]
  );

  const initialAssigned = normalizeGradeLabel(user?.classTeacher);

  const [tab, setTab] = useState(0);
  const [assignedClass, setAssignedClass] = useState(initialAssigned);
  const [enrolledCount, setEnrolledCount] = useState(null);
  const [gradeResolved, setGradeResolved] = useState(Boolean(initialAssigned));
  const [selectedDate, setSelectedDate] = useState(getTodayDateString);
  const [term, setTerm] = useState("Term 1");
  const [year, setYear] = useState(currentYear);

  // History state
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historySessions, setHistorySessions] = useState([]);
  const [historyTotals, setHistoryTotals] = useState({
    totalSessions: 0,
    totalSchoolDays: 0,
    totalEntries: 0,
    totalAttendances: 0,
    totalPresent: 0,
    totalAbsent: 0,
    totalLate: 0,
    totalExcused: 0,
    overallRate: 0,
  });

  useEffect(() => {
    let mounted = true;
    fetchAttendanceGrades()
      .then((data) => {
        if (!mounted) return;
        const resolved = normalizeGradeLabel(data.assignedClass) || initialAssigned;
        setAssignedClass(resolved);
        const match = Array.isArray(data.grades) && data.grades[0];
        if (match && typeof match.studentCount === "number") {
          setEnrolledCount(match.studentCount);
        }
      })
      .catch((err) => {
        console.warn("Could not verify assigned class from server:", err.message);
      })
      .finally(() => {
        if (mounted) setGradeResolved(true);
      });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadHistory = async () => {
    if (!assignedClass) return;
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const data = await fetchAttendanceHistory({
        grade: assignedClass,
        term,
        year,
        limit: 120,
      });
      setHistorySessions(Array.isArray(data.sessions) ? data.sessions : []);
      if (data.totals) setHistoryTotals(data.totals);
    } catch (err) {
      console.error("Failed to fetch class history:", err);
      setHistoryError(
        err.response?.data?.message || "Failed to load attendance history"
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 1 && assignedClass) {
      loadHistory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, assignedClass, term, year]);

  const chartData = useMemo(
    () =>
      historySessions
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-30)
        .map((s) => ({
          label: s.date.slice(5),
          date: s.date,
          present: s.summary?.presentCount || 0,
          late: s.summary?.lateCount || 0,
          absent: s.summary?.absentCount || 0,
          excused: s.summary?.excusedCount || 0,
          rate: s.summary?.attendanceRate || 0,
        })),
    [historySessions]
  );

  const handleExportHistoryCSV = () => {
    const headers = [
      "Date",
      "Grade",
      "Term",
      "Year",
      "Total Students",
      "Total Attendances (P+L)",
      "Present",
      "Late",
      "Absent",
      "Excused",
      "Attendance Rate (%)",
      "Marked By",
      "Notes",
    ];
    const rows = historySessions.map((s) => [
      s.date,
      s.grade,
      s.term,
      s.year,
      s.summary?.totalStudents ?? 0,
      s.summary?.totalAttendances ?? 0,
      s.summary?.presentCount ?? 0,
      s.summary?.lateCount ?? 0,
      s.summary?.absentCount ?? 0,
      s.summary?.excusedCount ?? 0,
      s.summary?.attendanceRate ?? 0,
      s.markedByName || "",
      s.notes || "",
    ]);
    const safeGrade = String(assignedClass).replace(/\s+/g, "_");
    downloadCSV(
      `attendance_history_${safeGrade}_${term.replace(/\s+/g, "")}_${year}.csv`,
      headers,
      rows
    );
  };

  if (!gradeResolved) {
    return (
      <Box sx={{ py: 10, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
        <CircularProgress />
        <Typography color="text.secondary">Loading your assigned class...</Typography>
      </Box>
    );
  }

  if (!assignedClass) {
    return (
      <Box sx={{ maxWidth: 800, mx: "auto", py: 6, px: 2 }}>
        <Alert severity="warning" variant="outlined" sx={{ borderRadius: 2.5, p: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
            No Class Assigned
          </Typography>
          <Typography variant="body2">
            Your teacher account does not have an assigned class yet. Please contact your school admin to assign your grade so you can take attendance for your students.
          </Typography>
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1320, mx: "auto", pb: 4 }}>
      {/* Hero Banner */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 },
          mb: 3,
          borderRadius: 3,
          color: "#fff",
          background:
            "linear-gradient(135deg, #1565c0 0%, #0d47a1 55%, #1b5e20 100%)",
          boxShadow: "0 8px 24px rgba(13,71,161,0.18)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.75 }}>
            <FactCheckIcon />
            <Typography
              variant="overline"
              sx={{ opacity: 0.9, fontWeight: 700, letterSpacing: 1.2 }}
            >
              Class Attendance Tracker
            </Typography>
          </Stack>
          <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.15 }}>
            {assignedClass} Register
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
            Showing only students enrolled in your assigned class ({assignedClass}).
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip
            icon={<LockIcon sx={{ color: "#fff !important", fontSize: 16 }} />}
            label={
              enrolledCount !== null
                ? `${assignedClass} · ${enrolledCount} student${enrolledCount === 1 ? "" : "s"}`
                : `Assigned: ${assignedClass}`
            }
            sx={{
              bgcolor: "rgba(255,255,255,0.22)",
              color: "#fff",
              fontWeight: 700,
              backdropFilter: "blur(4px)",
            }}
          />
          <Chip
            icon={<TodayIcon sx={{ color: "#fff !important" }} />}
            label={formatDisplayDate(selectedDate)}
            sx={{
              bgcolor: "rgba(255,255,255,0.16)",
              color: "#fff",
              fontWeight: 600,
            }}
          />
        </Stack>
      </Paper>

      {/* Controls Bar (grade locked to teacher's assigned class) */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2.5,
          borderRadius: 2.5,
          border: "1px solid #e0e0e0",
          bgcolor: "#fff",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
        }}
      >
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
          <Chip
            icon={<LockIcon />}
            label={`Class: ${assignedClass}`}
            color="primary"
            variant="outlined"
            sx={{ fontWeight: 700, height: 40, px: 0.75 }}
          />

          {tab === 0 && (
            <>
              <TextField
                size="small"
                type="date"
                label="Date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                inputProps={{ max: getTodayDateString() }}
                sx={{ width: 170 }}
              />
              <Stack direction="row" spacing={0.75}>
                <Button
                  size="small"
                  variant={
                    selectedDate === getDateOffsetString(-1) ? "contained" : "outlined"
                  }
                  onClick={() => setSelectedDate(getDateOffsetString(-1))}
                >
                  Yesterday
                </Button>
                <Button
                  size="small"
                  variant={
                    selectedDate === getTodayDateString() ? "contained" : "outlined"
                  }
                  onClick={() => setSelectedDate(getTodayDateString())}
                >
                  Today
                </Button>
              </Stack>
            </>
          )}

          <FormControl size="small" sx={{ minWidth: 115 }}>
            <InputLabel>Term</InputLabel>
            <Select
              value={term}
              label="Term"
              onChange={(e) => setTerm(e.target.value)}
            >
              {TERMS.map((t) => (
                <MenuItem key={t} value={t}>
                  {t}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 100 }}>
            <InputLabel>Year</InputLabel>
            <Select
              value={year}
              label="Year"
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {years.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </Paper>

      {/* Tabs */}
      <Paper
        elevation={0}
        sx={{
          mb: 2.5,
          borderRadius: 2.5,
          border: "1px solid #e0e0e0",
          bgcolor: "#fff",
        }}
      >
        <Tabs
          value={tab}
          onChange={(_, val) => setTab(val)}
          variant="fullWidth"
          sx={{
            "& .MuiTab-root": {
              fontWeight: 700,
              textTransform: "none",
              minHeight: 50,
              fontSize: { xs: "0.85rem", sm: "0.95rem" },
            },
          }}
        >
          <Tab icon={<FactCheckIcon />} iconPosition="start" label="Roll Call" />
          <Tab
            icon={<HistoryIcon />}
            iconPosition="start"
            label="History & Totals"
          />
        </Tabs>
      </Paper>

      {/* Tab 0: Roll Call */}
      {tab === 0 && (
        <AttendanceRollCall
          grade={assignedClass}
          date={selectedDate}
          term={term}
          year={year}
          onSaved={() => {
            if (tab === 1) loadHistory();
          }}
        />
      )}

      {/* Tab 1: History & Trends */}
      {tab === 1 && (
        <Box>
          {historyError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {historyError}
            </Alert>
          )}

          {/* Totals Cards */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
              gap: 2,
              mb: 3,
            }}
          >
            <SummaryCard
              title="Total Attendances"
              value={historyTotals.totalAttendances.toLocaleString()}
              subtitle={`${historyTotals.totalPresent} present + ${historyTotals.totalLate} late`}
              color="#155809"
              icon={<CheckCircleIcon />}
            />
            <SummaryCard
              title="Registers Recorded"
              value={historyTotals.totalSessions.toLocaleString()}
              subtitle={`${historyTotals.totalEntries.toLocaleString()} total student marks`}
              color="#1565c0"
              icon={<GroupsIcon />}
            />
            <SummaryCard
              title="Overall Rate"
              value={`${historyTotals.overallRate}%`}
              subtitle={`${assignedClass} · ${term} ${year}`}
              color={getRateColor(historyTotals.overallRate)}
              icon={<TrendingUpIcon />}
              progress={historyTotals.overallRate}
            />
            <SummaryCard
              title="Total Absent"
              value={historyTotals.totalAbsent.toLocaleString()}
              subtitle={`${historyTotals.totalExcused} excused absences`}
              color="#d32f2f"
              icon={<CancelIcon />}
            />
          </Box>

          {historyLoading ? (
            <Box sx={{ py: 6, textAlign: "center" }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              {/* Trend Chart */}
              {chartData.length > 0 && (
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    mb: 3,
                    borderRadius: 2.5,
                    border: "1px solid #e0e0e0",
                    bgcolor: "#fff",
                  }}
                >
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 700, mb: 2, color: "#1a202c" }}
                  >
                    {assignedClass} Daily Attendance Trend
                  </Typography>
                  <Box sx={{ width: "100%", height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#eceff1" />
                        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                        <YAxis
                          yAxisId="left"
                          allowDecimals={false}
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          domain={[0, 100]}
                          tickFormatter={(v) => `${v}%`}
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip />
                        <Legend />
                        <Bar
                          yAxisId="left"
                          dataKey="present"
                          name="Present"
                          stackId="a"
                          fill="#2e7d32"
                        />
                        <Bar
                          yAxisId="left"
                          dataKey="late"
                          name="Late"
                          stackId="a"
                          fill="#ef6c00"
                        />
                        <Bar
                          yAxisId="left"
                          dataKey="excused"
                          name="Excused"
                          stackId="a"
                          fill="#1565c0"
                        />
                        <Bar
                          yAxisId="left"
                          dataKey="absent"
                          name="Absent"
                          stackId="a"
                          fill="#d32f2f"
                          radius={[4, 4, 0, 0]}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="rate"
                          name="Rate (%)"
                          stroke="#0d47a1"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </Box>
                </Paper>
              )}

              {/* History Table */}
              <Paper
                elevation={0}
                sx={{
                  borderRadius: 2.5,
                  border: "1px solid #e0e0e0",
                  bgcolor: "#fff",
                  overflow: "hidden",
                }}
              >
                <Box
                  sx={{
                    p: 2,
                    borderBottom: "1px solid #eceff1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 1,
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Saved Registers ({historySessions.length})
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={handleExportHistoryCSV}
                    disabled={historySessions.length === 0}
                  >
                    Export History CSV
                  </Button>
                </Box>

                {historySessions.length === 0 ? (
                  <Box sx={{ p: 5, textAlign: "center", color: "text.secondary" }}>
                    <HistoryIcon sx={{ fontSize: 44, color: "#b0bec5", mb: 1 }} />
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      No attendance registers recorded yet for {assignedClass} ({term}{" "}
                      {year})
                    </Typography>
                    <Button
                      variant="contained"
                      sx={{ mt: 2 }}
                      onClick={() => setTab(0)}
                    >
                      Take Attendance Now
                    </Button>
                  </Box>
                ) : (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow
                          sx={{ "& th": { bgcolor: "#f5f7f8", fontWeight: 700, py: 1.3 } }}
                        >
                          <TableCell>Date</TableCell>
                          <TableCell align="center">Students</TableCell>
                          <TableCell align="center">Attended (P+L)</TableCell>
                          <TableCell align="center">Present</TableCell>
                          <TableCell align="center">Late</TableCell>
                          <TableCell align="center">Absent</TableCell>
                          <TableCell align="center">Excused</TableCell>
                          <TableCell align="center">Rate</TableCell>
                          <TableCell>Marked By</TableCell>
                          <TableCell align="right">Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {historySessions.map((s) => {
                          const rate = s.summary?.attendanceRate ?? 0;
                          return (
                            <TableRow key={s._id} hover>
                              <TableCell sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                                {formatDisplayDate(s.date)}
                              </TableCell>
                              <TableCell align="center">
                                {s.summary?.totalStudents ?? 0}
                              </TableCell>
                              <TableCell
                                align="center"
                                sx={{ fontWeight: 700, color: "#155809" }}
                              >
                                {s.summary?.totalAttendances ?? 0}
                              </TableCell>
                              <TableCell
                                align="center"
                                sx={{ color: "#2e7d32", fontWeight: 600 }}
                              >
                                {s.summary?.presentCount ?? 0}
                              </TableCell>
                              <TableCell
                                align="center"
                                sx={{ color: "#ef6c00", fontWeight: 600 }}
                              >
                                {s.summary?.lateCount ?? 0}
                              </TableCell>
                              <TableCell
                                align="center"
                                sx={{ color: "#d32f2f", fontWeight: 600 }}
                              >
                                {s.summary?.absentCount ?? 0}
                              </TableCell>
                              <TableCell
                                align="center"
                                sx={{ color: "#1565c0", fontWeight: 600 }}
                              >
                                {s.summary?.excusedCount ?? 0}
                              </TableCell>
                              <TableCell align="center">
                                <Chip
                                  size="small"
                                  label={`${rate}%`}
                                  sx={{
                                    fontWeight: 700,
                                    bgcolor:
                                      rate >= 90
                                        ? "#e8f5e9"
                                        : rate >= 75
                                        ? "#fff3e0"
                                        : "#ffebee",
                                    color: getRateColor(rate),
                                  }}
                                />
                              </TableCell>
                              <TableCell sx={{ color: "text.secondary" }}>
                                {s.markedByName || "—"}
                              </TableCell>
                              <TableCell align="right">
                                <Button
                                  size="small"
                                  variant="text"
                                  startIcon={<EditIcon />}
                                  onClick={() => {
                                    setSelectedDate(s.date);
                                    setTab(0);
                                  }}
                                >
                                  Edit
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Paper>
            </>
          )}
        </Box>
      )}
    </Box>
  );
};

const SummaryCard = ({ title, value, subtitle, color, icon, progress }) => (
  <Paper
    elevation={0}
    sx={{
      p: 2.2,
      borderRadius: 2.5,
      border: "1px solid #e0e0e0",
      borderTop: `4px solid ${color}`,
      bgcolor: "#fff",
    }}
  >
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        mb: 1,
      }}
    >
      <Typography
        variant="caption"
        sx={{
          fontWeight: 700,
          color: "#546e7a",
          textTransform: "uppercase",
          letterSpacing: 0.5,
        }}
      >
        {title}
      </Typography>
      <Box
        sx={{
          color,
          bgcolor: `${color}15`,
          p: 0.7,
          borderRadius: 1.5,
          display: "flex",
        }}
      >
        {icon}
      </Box>
    </Box>
    <Typography variant="h4" sx={{ fontWeight: 800, color: "#1a202c", lineHeight: 1.1 }}>
      {value}
    </Typography>
    <Typography
      variant="caption"
      sx={{ color: "#607d8b", mt: 0.5, display: "block" }}
    >
      {subtitle}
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

export default TeacherAttendance;
