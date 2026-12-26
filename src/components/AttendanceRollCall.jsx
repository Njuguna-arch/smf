import React, { useState, useEffect, useMemo } from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  Avatar,
  Chip,
  TextField,
  InputAdornment,
  LinearProgress,
  CircularProgress,
  Alert,
  Snackbar,
  Tooltip,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Stack,
  Divider,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import AccessTimeFilledIcon from "@mui/icons-material/AccessTimeFilled";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import SaveIcon from "@mui/icons-material/Save";
import DownloadIcon from "@mui/icons-material/Download";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import ClearAllIcon from "@mui/icons-material/ClearAll";
import GroupIcon from "@mui/icons-material/Group";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import {
  fetchClassAttendance,
  saveClassAttendance,
  downloadCSV,
  formatDisplayDate,
} from "../services/attendanceService";
import { getPhotoUrl, DEFAULT_AVATAR } from "../config";

const STATUS_CONFIG = {
  present: {
    label: "Present",
    short: "P",
    color: "#1b5e20",
    bg: "#e8f5e9",
    activeBg: "#2e7d32",
    border: "#a5d6a7",
    icon: <CheckCircleIcon fontSize="small" />,
  },
  absent: {
    label: "Absent",
    short: "A",
    color: "#b71c1c",
    bg: "#ffebee",
    activeBg: "#d32f2f",
    border: "#ef9a9a",
    icon: <CancelIcon fontSize="small" />,
  },
  late: {
    label: "Late",
    short: "L",
    color: "#e65100",
    bg: "#fff3e0",
    activeBg: "#ef6c00",
    border: "#ffcc80",
    icon: <AccessTimeFilledIcon fontSize="small" />,
  },
  excused: {
    label: "Excused",
    short: "E",
    color: "#0d47a1",
    bg: "#e3f2fd",
    activeBg: "#1565c0",
    border: "#90caf9",
    icon: <EventBusyIcon fontSize="small" />,
  },
};

const getRateColor = (rate) => {
  if (rate >= 90) return "#2e7d32";
  if (rate >= 75) return "#ef6c00";
  return "#d32f2f";
};

const AttendanceRollCall = ({
  grade,
  date,
  term,
  year,
  onSaved,
  compact = false,
}) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);
  const [notes, setNotes] = useState("");
  const [isMarked, setIsMarked] = useState(false);
  const [markedByName, setMarkedByName] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [toast, setToast] = useState({ open: false, message: "", severity: "success" });

  const loadRoster = async () => {
    if (!grade || !date) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchClassAttendance({ grade, date, term, year });
      setRows(Array.isArray(data.students) ? data.students : []);
      setNotes(data.notes || "");
      setIsMarked(Boolean(data.isMarked));
      setMarkedByName(data.markedByName || "");
      setUpdatedAt(data.updatedAt || null);
      setDirty(false);
    } catch (err) {
      console.error("Failed to load roster:", err);
      setError(err.response?.data?.message || "Failed to load class roster");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoster();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade, date, term, year]);

  const liveCounts = useMemo(() => {
    const total = rows.length;
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;
    for (const r of rows) {
      if (r.status === "present") present++;
      else if (r.status === "absent") absent++;
      else if (r.status === "late") late++;
      else if (r.status === "excused") excused++;
    }
    const attended = present + late;
    const rate = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;
    return { total, present, absent, late, excused, attended, rate };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (r.name || "").toLowerCase().includes(q) ||
        (r.admissionNumber || "").toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter]);

  const setStudentStatus = (studentId, status) => {
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, status } : r))
    );
    setDirty(true);
  };

  const setStudentRemark = (studentId, remark) => {
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, remark } : r))
    );
    setDirty(true);
  };

  const markAll = (status) => {
    if (rows.length === 0) return;
    setRows((prev) => prev.map((r) => ({ ...r, status })));
    setDirty(true);
  };

  const handleSave = async () => {
    if (rows.length === 0) {
      setToast({ open: true, message: "No students to mark in this grade.", severity: "warning" });
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        grade,
        date,
        term,
        year,
        notes,
        records: rows.map((r) => ({
          studentId: r.studentId,
          name: r.name,
          admissionNumber: r.admissionNumber,
          status: r.status,
          remark: r.remark || "",
        })),
      };
      const res = await saveClassAttendance(payload);
      setIsMarked(true);
      setDirty(false);
      setMarkedByName(res.attendance?.markedByName || "");
      setUpdatedAt(res.attendance?.updatedAt || new Date().toISOString());
      setToast({
        open: true,
        message: res.message || "Attendance saved successfully!",
        severity: "success",
      });
      await loadRoster();
      if (onSaved) onSaved(res.attendance);
    } catch (err) {
      console.error("Failed to save attendance:", err);
      const msg = err.response?.data?.message || "Failed to save attendance";
      setError(msg);
      setToast({ open: true, message: msg, severity: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "Date",
      "Grade",
      "Term",
      "Year",
      "Admission No",
      "Student Name",
      "Status",
      "Remark",
      "Term Attended",
      "Term Sessions",
      "Term Rate (%)",
    ];
    const dataRows = rows.map((r) => [
      date,
      grade,
      term,
      year,
      r.admissionNumber || "",
      r.name,
      r.status.toUpperCase(),
      r.remark || "",
      r.stats?.totalAttendances ?? 0,
      r.stats?.totalSessions ?? 0,
      r.stats?.rate ?? 0,
    ]);
    const safeGrade = String(grade).replace(/\s+/g, "_");
    downloadCSV(`attendance_${safeGrade}_${date}.csv`, headers, dataRows);
  };

  if (loading) {
    return (
      <Box sx={{ py: 6, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
        <CircularProgress color="success" />
        <Typography color="text.secondary">Loading {grade} roster for {formatDisplayDate(date)}...</Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Status Banner */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2.5,
          borderRadius: 2.5,
          border: "1px solid",
          borderColor: isMarked ? "#a5d6a7" : "#ffe082",
          background: isMarked
            ? "linear-gradient(135deg, #e8f5e9 0%, #f1f8e9 100%)"
            : "linear-gradient(135deg, #fff8e1 0%, #fffde7 100%)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          <Chip
            icon={isMarked ? <CheckCircleIcon /> : <AccessTimeFilledIcon />}
            label={isMarked ? "Register Saved" : "Not Marked Yet"}
            color={isMarked ? "success" : "warning"}
            sx={{ fontWeight: 700 }}
          />
          <Typography variant="body2" sx={{ color: "#263238", fontWeight: 500 }}>
            <strong>{grade}</strong> · {formatDisplayDate(date)} · {term} {year}
            {isMarked && markedByName ? ` · Marked by ${markedByName}` : ""}
            {updatedAt ? ` · Updated ${new Date(updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}
          </Typography>
          {dirty && (
            <Chip label="Unsaved changes" size="small" color="error" variant="outlined" sx={{ fontWeight: 600 }} />
          )}
        </Box>
        <Button
          size="small"
          variant="outlined"
          color="primary"
          startIcon={<DownloadIcon />}
          onClick={handleExportCSV}
          disabled={rows.length === 0}
        >
          Export CSV
        </Button>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Live KPI Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, 1fr)",
            sm: "repeat(3, 1fr)",
            md: "repeat(6, 1fr)",
          },
          gap: 1.5,
          mb: 2.5,
        }}
      >
        <KpiMini
          label="Students"
          value={liveCounts.total}
          color="#37474f"
          bg="#f5f7f8"
          icon={<GroupIcon fontSize="small" />}
        />
        <KpiMini
          label="Present"
          value={liveCounts.present}
          sub={liveCounts.total > 0 ? `${((liveCounts.present / liveCounts.total) * 100).toFixed(0)}%` : "0%"}
          color="#2e7d32"
          bg="#e8f5e9"
          icon={<CheckCircleIcon fontSize="small" />}
        />
        <KpiMini
          label="Absent"
          value={liveCounts.absent}
          sub={liveCounts.total > 0 ? `${((liveCounts.absent / liveCounts.total) * 100).toFixed(0)}%` : "0%"}
          color="#d32f2f"
          bg="#ffebee"
          icon={<CancelIcon fontSize="small" />}
        />
        <KpiMini
          label="Late"
          value={liveCounts.late}
          sub={liveCounts.total > 0 ? `${((liveCounts.late / liveCounts.total) * 100).toFixed(0)}%` : "0%"}
          color="#ef6c00"
          bg="#fff3e0"
          icon={<AccessTimeFilledIcon fontSize="small" />}
        />
        <KpiMini
          label="Excused"
          value={liveCounts.excused}
          sub={liveCounts.total > 0 ? `${((liveCounts.excused / liveCounts.total) * 100).toFixed(0)}%` : "0%"}
          color="#1565c0"
          bg="#e3f2fd"
          icon={<EventBusyIcon fontSize="small" />}
        />
        <Paper
          elevation={0}
          sx={{
            p: 1.5,
            borderRadius: 2,
            border: "1px solid #e0e0e0",
            bgcolor: "#fff",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: "#546e7a", textTransform: "uppercase" }}>
              Rate
            </Typography>
            <TrendingUpIcon fontSize="small" sx={{ color: getRateColor(liveCounts.rate) }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 800, color: getRateColor(liveCounts.rate), lineHeight: 1.1 }}>
            {liveCounts.rate}%
          </Typography>
          <LinearProgress
            variant="determinate"
            value={liveCounts.rate}
            sx={{
              mt: 0.8,
              height: 6,
              borderRadius: 3,
              bgcolor: "#eceff1",
              "& .MuiLinearProgress-bar": { bgcolor: getRateColor(liveCounts.rate), borderRadius: 3 },
            }}
          />
        </Paper>
      </Box>

      {/* Toolbar: Search, Filter Chips, Quick Bulk Actions */}
      <Paper
        elevation={0}
        sx={{
          p: 1.5,
          mb: 2,
          borderRadius: 2,
          border: "1px solid #e0e0e0",
          bgcolor: "#fff",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
        }}
      >
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
          <TextField
            size="small"
            placeholder="Search name or admission no..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: 220 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
            }}
          />
          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
            {[
              { key: "all", label: `All (${liveCounts.total})` },
              { key: "present", label: `Present (${liveCounts.present})` },
              { key: "absent", label: `Absent (${liveCounts.absent})` },
              { key: "late", label: `Late (${liveCounts.late})` },
              { key: "excused", label: `Excused (${liveCounts.excused})` },
            ].map((item) => (
              <Chip
                key={item.key}
                label={item.label}
                size="small"
                clickable
                onClick={() => setStatusFilter(item.key)}
                color={
                  statusFilter === item.key
                    ? item.key === "present"
                      ? "success"
                      : item.key === "absent"
                      ? "error"
                      : item.key === "late"
                      ? "warning"
                      : item.key === "excused"
                      ? "info"
                      : "primary"
                    : "default"
                }
                variant={statusFilter === item.key ? "filled" : "outlined"}
                sx={{ fontWeight: 600 }}
              />
            ))}
          </Stack>
        </Box>

        <Stack direction="row" spacing={1}>
          <Button
            size="small"
            variant="outlined"
            color="success"
            startIcon={<DoneAllIcon />}
            onClick={() => markAll("present")}
            disabled={rows.length === 0}
          >
            All Present
          </Button>
          <Button
            size="small"
            variant="outlined"
            color="error"
            startIcon={<ClearAllIcon />}
            onClick={() => markAll("absent")}
            disabled={rows.length === 0}
          >
            All Absent
          </Button>
        </Stack>
      </Paper>

      {/* Roster Table */}
      {rows.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 5,
            textAlign: "center",
            borderRadius: 2.5,
            border: "1px dashed #bdbdbd",
            bgcolor: "#fafafa",
          }}
        >
          <GroupIcon sx={{ fontSize: 48, color: "#90a4ae", mb: 1 }} />
          <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 600 }}>
            No students enrolled in {grade}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Add students to {grade} in Manage Users to start taking attendance.
          </Typography>
        </Paper>
      ) : (
        <TableContainer
          component={Paper}
          elevation={0}
          sx={{
            borderRadius: 2.5,
            border: "1px solid #e0e0e0",
            maxHeight: compact ? 420 : "none",
          }}
        >
          <Table size="small" stickyHeader={compact}>
            <TableHead>
              <TableRow sx={{ "& th": { bgcolor: "#f5f7f8", fontWeight: 700, color: "#37474f", py: 1.4 } }}>
                <TableCell width={44}>#</TableCell>
                <TableCell>Student</TableCell>
                <TableCell>Term Total</TableCell>
                <TableCell align="center">Attendance Status</TableCell>
                <TableCell sx={{ minWidth: 190 }}>Remark (Optional)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4, color: "text.secondary" }}>
                    No students match the current filter.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRows.map((student, idx) => {
                  const sConf = STATUS_CONFIG[student.status] || STATUS_CONFIG.present;
                  const termRate = student.stats?.rate ?? 0;
                  const termSessions = student.stats?.totalSessions ?? 0;
                  const termAttended = student.stats?.totalAttendances ?? 0;

                  return (
                    <TableRow
                      key={student.studentId}
                      hover
                      sx={{
                        borderLeft: `4px solid ${sConf.activeBg}`,
                        bgcolor:
                          student.status === "absent"
                            ? "rgba(211,47,47,0.03)"
                            : student.status === "late"
                            ? "rgba(239,108,0,0.03)"
                            : student.status === "excused"
                            ? "rgba(21,101,192,0.03)"
                            : "inherit",
                      }}
                    >
                      <TableCell sx={{ color: "text.secondary", fontWeight: 600 }}>
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                          <Avatar
                            src={getPhotoUrl(student.photoUrl)}
                            alt={student.name}
                            imgProps={{
                              crossOrigin: "anonymous",
                              onError: (e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = DEFAULT_AVATAR;
                              },
                            }}
                            sx={{ width: 38, height: 38, border: `2px solid ${sConf.border}` }}
                          />
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 700, color: "#1a202c" }}>
                              {student.name}
                            </Typography>
                            <Typography variant="caption" sx={{ color: "#607d8b" }}>
                              {student.admissionNumber || "No ADM"}
                              {student.isArchivedStudent ? " · Archived" : ""}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        {termSessions > 0 ? (
                          <Tooltip
                            title={`Present: ${student.stats.present} · Late: ${student.stats.late} · Absent: ${student.stats.absent} · Excused: ${student.stats.excused}`}
                          >
                            <Chip
                              size="small"
                              label={`${termRate}% (${termAttended}/${termSessions})`}
                              sx={{
                                fontWeight: 700,
                                fontSize: "0.72rem",
                                bgcolor:
                                  termRate >= 90
                                    ? "#e8f5e9"
                                    : termRate >= 75
                                    ? "#fff3e0"
                                    : "#ffebee",
                                color: getRateColor(termRate),
                              }}
                            />
                          </Tooltip>
                        ) : (
                          <Typography variant="caption" color="text.secondary">
                            First entry
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={0.6} justifyContent="center">
                          {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                            const active = student.status === key;
                            return (
                              <Tooltip key={key} title={cfg.label}>
                                <Button
                                  size="small"
                                  onClick={() => setStudentStatus(student.studentId, key)}
                                  variant={active ? "contained" : "outlined"}
                                  sx={{
                                    minWidth: compact ? 38 : 78,
                                    px: compact ? 0.8 : 1.2,
                                    py: 0.45,
                                    fontSize: "0.75rem",
                                    fontWeight: 700,
                                    borderRadius: 1.5,
                                    color: active ? "#fff" : cfg.color,
                                    bgcolor: active ? cfg.activeBg : "transparent",
                                    borderColor: active ? cfg.activeBg : cfg.border,
                                    boxShadow: active ? `0 2px 6px ${cfg.activeBg}40` : "none",
                                    "&:hover": {
                                      bgcolor: active ? cfg.activeBg : cfg.bg,
                                      borderColor: cfg.activeBg,
                                    },
                                  }}
                                >
                                  {compact ? cfg.short : cfg.label}
                                </Button>
                              </Tooltip>
                            );
                          })}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          fullWidth
                          placeholder="e.g. Sick, Traffic..."
                          value={student.remark || ""}
                          onChange={(e) => setStudentRemark(student.studentId, e.target.value)}
                          inputProps={{ maxLength: 180, style: { fontSize: "0.82rem", padding: "6px 10px" } }}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Session Notes + Save Action Bar */}
      <Paper
        elevation={0}
        sx={{
          mt: 2.5,
          p: 2,
          borderRadius: 2.5,
          border: "1px solid #dcedc8",
          bgcolor: "#f9fbe7",
        }}
      >
        <TextField
          fullWidth
          size="small"
          label="Class Session Notes (Optional)"
          placeholder="e.g. Heavy morning rain, sports day, school trip..."
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setDirty(true);
          }}
          sx={{ mb: 1.5 }}
        />
        <Divider sx={{ mb: 1.5 }} />
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
            <Typography variant="body2" sx={{ fontWeight: 700, color: "#37474f" }}>
              Total Attended: {liveCounts.attended}/{liveCounts.total} ({liveCounts.rate}%)
            </Typography>
            <Chip size="small" label={`${liveCounts.present} P`} sx={{ bgcolor: "#e8f5e9", color: "#2e7d32", fontWeight: 700 }} />
            <Chip size="small" label={`${liveCounts.late} L`} sx={{ bgcolor: "#fff3e0", color: "#ef6c00", fontWeight: 700 }} />
            <Chip size="small" label={`${liveCounts.absent} A`} sx={{ bgcolor: "#ffebee", color: "#d32f2f", fontWeight: 700 }} />
            <Chip size="small" label={`${liveCounts.excused} E`} sx={{ bgcolor: "#e3f2fd", color: "#1565c0", fontWeight: 700 }} />
          </Box>

          <Button
            variant="contained"
            size="large"
            startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
            onClick={handleSave}
            disabled={saving || rows.length === 0}
            sx={{
              px: 3.5,
              borderRadius: 2,
              fontWeight: 700,
              color: "#fff",
              background: "linear-gradient(135deg, #155809 0%, #2e7d32 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #0d3d07 0%, #1b5e20 100%)",
              },
              "&.Mui-disabled": {
                background: "#cfd8dc",
                color: "#546e7a",
              },
            }}
          >
            {saving
              ? "Saving..."
              : isMarked
              ? "Update Attendance"
              : "Save Attendance"}
          </Button>
        </Box>
      </Paper>

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setToast((t) => ({ ...t, open: false }))}
          severity={toast.severity}
          variant="filled"
          sx={{ width: "100%", fontWeight: 600 }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

const KpiMini = ({ label, value, sub, color, bg, icon }) => (
  <Paper
    elevation={0}
    sx={{
      p: 1.5,
      borderRadius: 2,
      bgcolor: bg,
      border: `1px solid ${color}25`,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
    }}
  >
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.4 }}>
      <Typography variant="caption" sx={{ fontWeight: 700, color, textTransform: "uppercase", letterSpacing: 0.4 }}>
        {label}
      </Typography>
      <Box sx={{ color, display: "flex" }}>{icon}</Box>
    </Box>
    <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.8 }}>
      <Typography variant="h5" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>
        {value}
      </Typography>
      {sub && (
        <Typography variant="caption" sx={{ fontWeight: 700, color: `${color}cc` }}>
          {sub}
        </Typography>
      )}
    </Box>
  </Paper>
);

export default AttendanceRollCall;
