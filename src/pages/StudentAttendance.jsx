import React, { useState, useEffect, useMemo } from "react";
import {
  Box,
  Paper,
  Typography,
  Chip,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  LinearProgress,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import AccessTimeFilledIcon from "@mui/icons-material/AccessTimeFilled";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  fetchStudentAttendance,
  formatDisplayDate,
} from "../services/attendanceService";

const STATUS_BADGE = {
  present: { label: "Present", color: "success" },
  late: { label: "Late", color: "warning" },
  absent: { label: "Absent", color: "error" },
  excused: { label: "Excused", color: "info" },
};

const getRateColor = (rate) => {
  if (rate >= 90) return "#2e7d32";
  if (rate >= 75) return "#ef6c00";
  return "#d32f2f";
};

const StudentAttendance = () => {
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from(new Set([currentYear - 1, currentYear, currentYear + 1, 2026])).sort((a, b) => b - a),
    [currentYear]
  );

  const [term, setTerm] = useState("All");
  const [year, setYear] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");
    fetchStudentAttendance("me", {
      term: term === "All" ? "" : term,
      year: year === "All" ? "" : year,
    })
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch((err) => {
        if (mounted) setError(err.response?.data?.message || "Failed to load your attendance");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [term, year]);

  const monthlyData = useMemo(() => {
    if (!data?.history) return [];
    const map = new Map();
    for (const h of data.history) {
      const key = h.date.slice(0, 7); // YYYY-MM
      if (!map.has(key)) {
        map.set(key, { month: key, Present: 0, Late: 0, Absent: 0, Excused: 0 });
      }
      const row = map.get(key);
      if (h.status === "present") row.Present++;
      else if (h.status === "late") row.Late++;
      else if (h.status === "absent") row.Absent++;
      else if (h.status === "excused") row.Excused++;
    }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [data]);

  const s = data?.summary || {
    totalSessions: 0,
    totalAttendances: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    attendanceRate: 0,
    currentStreak: 0,
  };

  return (
    <Box sx={{ maxWidth: 1100, mx: "auto", p: { xs: 1.5, md: 3 } }}>
      {/* Hero Banner */}
      <Paper
        elevation={0}
        sx={{
          p: 3,
          mb: 3,
          borderRadius: 3,
          color: "#fff",
          background: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
          boxShadow: "0 10px 24px rgba(22,163,74,0.22)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
            <EventAvailableIcon />
            <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1.1 }}>
              My Attendance Record
            </Typography>
          </Stack>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            {s.attendanceRate}% Attendance Rate
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
            You attended <strong>{s.totalAttendances}</strong> out of <strong>{s.totalSessions}</strong> recorded school days.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          <Chip
            icon={<LocalFireDepartmentIcon sx={{ color: "#ffd54f !important" }} />}
            label={`${s.currentStreak} day streak`}
            sx={{
              bgcolor: "rgba(255,255,255,0.18)",
              color: "#fff",
              fontWeight: 800,
              fontSize: "0.95rem",
              py: 2.2,
            }}
          />
          <FormControl size="small" sx={{ minWidth: 110, bgcolor: "rgba(255,255,255,0.92)", borderRadius: 1 }}>
            <InputLabel>Term</InputLabel>
            <Select value={term} label="Term" onChange={(e) => setTerm(e.target.value)}>
              <MenuItem value="All">All Terms</MenuItem>
              <MenuItem value="Term 1">Term 1</MenuItem>
              <MenuItem value="Term 2">Term 2</MenuItem>
              <MenuItem value="Term 3">Term 3</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 105, bgcolor: "rgba(255,255,255,0.92)", borderRadius: 1 }}>
            <InputLabel>Year</InputLabel>
            <Select value={year} label="Year" onChange={(e) => setYear(e.target.value)}>
              <MenuItem value="All">All Years</MenuItem>
              {years.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ py: 6, textAlign: "center" }}>
          <CircularProgress color="success" />
        </Box>
      ) : (
        <>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
              gap: 2,
              mb: 3,
            }}
          >
            <StatTile label="Present" value={s.present} color="#2e7d32" icon={<CheckCircleIcon />} />
            <StatTile label="Late" value={s.late} color="#ef6c00" icon={<AccessTimeFilledIcon />} />
            <StatTile label="Absent" value={s.absent} color="#d32f2f" icon={<CancelIcon />} />
            <StatTile label="Excused" value={s.excused} color="#1565c0" icon={<EventBusyIcon />} />
          </Box>

          <Paper
            elevation={0}
            sx={{ p: 2.5, mb: 3, borderRadius: 2.5, border: "1px solid #e0e0e0", bgcolor: "#fff" }}
          >
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Overall Progress
              </Typography>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: getRateColor(s.attendanceRate) }}>
                {s.attendanceRate}%
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={s.attendanceRate}
              sx={{
                height: 10,
                borderRadius: 5,
                bgcolor: "#eceff1",
                "& .MuiLinearProgress-bar": { bgcolor: getRateColor(s.attendanceRate), borderRadius: 5 },
              }}
            />
          </Paper>

          {monthlyData.length > 0 && (
            <Paper
              elevation={0}
              sx={{ p: 2.5, mb: 3, borderRadius: 2.5, border: "1px solid #e0e0e0", bgcolor: "#fff" }}
            >
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                Monthly Attendance Breakdown
              </Typography>
              <Box sx={{ width: "100%", height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eceff1" />
                    <XAxis dataKey="month" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Present" stackId="a" fill="#2e7d32" />
                    <Bar dataKey="Late" stackId="a" fill="#ef6c00" />
                    <Bar dataKey="Excused" stackId="a" fill="#1565c0" />
                    <Bar dataKey="Absent" stackId="a" fill="#d32f2f" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Paper>
          )}

          <Paper
            elevation={0}
            sx={{ borderRadius: 2.5, border: "1px solid #e0e0e0", bgcolor: "#fff", overflow: "hidden" }}
          >
            <Box sx={{ p: 2, borderBottom: "1px solid #eceff1" }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Attendance Log ({data?.history?.length || 0})
              </Typography>
            </Box>
            {data?.history?.length > 0 ? (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ "& th": { bgcolor: "#f5f7f8", fontWeight: 700 } }}>
                      <TableCell>Date</TableCell>
                      <TableCell>Grade</TableCell>
                      <TableCell>Term / Year</TableCell>
                      <TableCell align="center">Status</TableCell>
                      <TableCell>Teacher Remark</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.history.map((h) => {
                      const badge = STATUS_BADGE[h.status] || STATUS_BADGE.present;
                      return (
                        <TableRow key={h.attendanceId} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{formatDisplayDate(h.date)}</TableCell>
                          <TableCell>{h.grade}</TableCell>
                          <TableCell>{h.term} {h.year}</TableCell>
                          <TableCell align="center">
                            <Chip size="small" label={badge.label} color={badge.color} sx={{ fontWeight: 700 }} />
                          </TableCell>
                          <TableCell sx={{ color: "text.secondary" }}>{h.remark || "—"}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Box sx={{ p: 5, textAlign: "center", color: "text.secondary" }}>
                No attendance records found for the selected filter.
              </Box>
            )}
          </Paper>
        </>
      )}
    </Box>
  );
};

const StatTile = ({ label, value, color, icon }) => (
  <Paper
    elevation={0}
    sx={{
      p: 2,
      borderRadius: 2.5,
      border: "1px solid #e0e0e0",
      borderTop: `4px solid ${color}`,
      bgcolor: "#fff",
    }}
  >
    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.5 }}>
      <Typography variant="caption" sx={{ fontWeight: 700, color: "#546e7a", textTransform: "uppercase" }}>
        {label}
      </Typography>
      <Box sx={{ color, display: "flex" }}>{icon}</Box>
    </Box>
    <Typography variant="h4" sx={{ fontWeight: 800, color }}>
      {value}
    </Typography>
  </Paper>
);

export default StudentAttendance;
