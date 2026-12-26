import React, { useMemo, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Avatar,
  Chip,
  Stack,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  IconButton,
  Tooltip,
} from "@mui/material";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import RemoveCircleOutlineIcon from "@mui/icons-material/RemoveCircleOutline";
import EditIcon from "@mui/icons-material/Edit";
import {
  bulkUpdateFeeEnrollments,
  updateStudentFeeEnrollment,
  formatKES,
} from "../services/feeService";
import { getPhotoUrl, DEFAULT_AVATAR } from "../config";

const STATUS_STYLE = {
  Paid: { bg: "#e8f5e9", color: "#1b5e20" },
  Partial: { bg: "#e3f2fd", color: "#0d47a1" },
  Pending: { bg: "#fff8e1", color: "#b45309" },
};

const OptionalServiceTab = ({
  service, // "lunch" | "transport"
  title,
  subtitle,
  icon,
  term,
  year,
  allStudents,
  transportUnitFee = 3000,
  onCollect,
  onRefresh,
  onToast,
}) => {
  const isLunch = service === "lunch";
  const optKey = isLunch ? "lunchOptIn" : "transportOptIn";
  const dueKey = isLunch ? "lunchDue" : "transportDue";
  const paidKey = isLunch ? "lunchPaid" : "transportPaid";
  const pendingKey = isLunch ? "lunchPending" : "transportPending";

  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("All");

  // Add Students from Population Dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [popSearch, setPopSearch] = useState("");
  const [popGrade, setPopGrade] = useState("All");
  const [selectedIds, setSelectedIds] = useState([]);
  const [routeInput, setRouteInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Edit route dialog (transport only)
  const [routeEditStudent, setRouteEditStudent] = useState(null);
  const [routeEditValue, setRouteEditValue] = useState("");

  const availableGrades = useMemo(() => {
    const set = new Set();
    allStudents.forEach((s) => {
      if (s.grade) set.add(s.grade);
    });
    return Array.from(set);
  }, [allStudents]);

  const optedInStudents = useMemo(
    () => allStudents.filter((s) => Boolean(s[optKey])),
    [allStudents, optKey]
  );

  const notOptedInStudents = useMemo(
    () => allStudents.filter((s) => !s[optKey]),
    [allStudents, optKey]
  );

  const filteredOpted = useMemo(() => {
    const q = search.trim().toLowerCase();
    return optedInStudents.filter((s) => {
      if (gradeFilter !== "All" && s.grade !== gradeFilter) return false;
      if (!q) return true;
      return (
        (s.name || "").toLowerCase().includes(q) ||
        (s.admissionNumber || "").toLowerCase().includes(q) ||
        (s.transportRoute || "").toLowerCase().includes(q)
      );
    });
  }, [optedInStudents, search, gradeFilter]);

  const filteredPopulation = useMemo(() => {
    const q = popSearch.trim().toLowerCase();
    return notOptedInStudents.filter((s) => {
      if (popGrade !== "All" && s.grade !== popGrade) return false;
      if (!q) return true;
      return (
        (s.name || "").toLowerCase().includes(q) ||
        (s.admissionNumber || "").toLowerCase().includes(q) ||
        (s.grade || "").toLowerCase().includes(q)
      );
    });
  }, [notOptedInStudents, popSearch, popGrade]);

  const stats = useMemo(() => {
    let expected = 0;
    let collected = 0;
    let pending = 0;
    optedInStudents.forEach((s) => {
      expected += Number(s[dueKey] || 0);
      collected += Number(s[paidKey] || 0);
      pending += Number(s[pendingKey] || 0);
    });
    return {
      count: optedInStudents.length,
      expected,
      collected,
      pending,
    };
  }, [optedInStudents, dueKey, paidKey, pendingKey]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    const filteredIds = filteredPopulation.map((s) => s.studentId);
    const allSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleBulkAdd = async () => {
    if (selectedIds.length === 0) {
      onToast?.("Select at least one student to add.", "warning");
      return;
    }
    setSubmitting(true);
    try {
      const res = await bulkUpdateFeeEnrollments({
        service,
        studentIds: selectedIds,
        optIn: true,
        term,
        year,
        transportRoute: !isLunch ? routeInput : undefined,
      });
      onToast?.(res.message || "Students added successfully!", "success");
      setDialogOpen(false);
      setSelectedIds([]);
      setRouteInput("");
      await onRefresh();
    } catch (err) {
      onToast?.(err.response?.data?.message || "Failed to add students", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (student) => {
    if (
      !window.confirm(
        `Remove ${student.name} from optional ${isLunch ? "Lunch" : "Transport"} for ${term} ${year}?`
      )
    ) {
      return;
    }
    try {
      await updateStudentFeeEnrollment(student.studentId, {
        term,
        year,
        [optKey]: false,
      });
      onToast?.(`${student.name} removed from ${isLunch ? "Lunch" : "Transport"}`, "info");
      await onRefresh();
    } catch (err) {
      onToast?.(err.response?.data?.message || "Failed to remove student", "error");
    }
  };

  const handleSaveRoute = async () => {
    if (!routeEditStudent) return;
    try {
      await updateStudentFeeEnrollment(routeEditStudent.studentId, {
        term,
        year,
        transportRoute: routeEditValue,
      });
      onToast?.("Transport route updated", "success");
      setRouteEditStudent(null);
      await onRefresh();
    } catch (err) {
      onToast?.(err.response?.data?.message || "Failed to update route", "error");
    }
  };

  const getItemStatus = (s) => {
    const due = Number(s[dueKey] || 0);
    const paid = Number(s[paidKey] || 0);
    if (due === 0 || paid >= due) return "Paid";
    if (paid > 0) return "Partial";
    return "Pending";
  };

  return (
    <Box>
      {/* Top 4 Gradient Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(1, 1fr)", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
          gap: 2,
          mb: 2.5,
        }}
      >
        <GradientCard
          label={isLunch ? "Lunch Students" : "Transport Students"}
          value={stats.count}
          sub={`of ${allStudents.length} total students`}
          gradient="linear-gradient(135deg, #22c55e 0%, #16a34a 100%)"
        />
        <GradientCard
          label="Expected Fees"
          value={formatKES(stats.expected)}
          sub={isLunch ? "Grade-wise lunch rate" : `${formatKES(transportUnitFee)} per student`}
          gradient="linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)"
        />
        <GradientCard
          label="Collected"
          value={formatKES(stats.collected)}
          sub={`${term} ${year}`}
          gradient="linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)"
        />
        <GradientCard
          label="Pending"
          value={formatKES(stats.pending)}
          sub="remaining balance"
          gradient="linear-gradient(135deg, #fb923c 0%, #ea580c 100%)"
        />
      </Box>

      {/* Main Card */}
      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          border: "1px solid #e2e8f0",
          bgcolor: "#fff",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            p: 2.25,
            borderBottom: "1px solid #f1f5f9",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <Box sx={{ color: "#ea580c", display: "flex" }}>{icon}</Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: "#1e293b", lineHeight: 1.15 }}>
                {title}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {subtitle}
              </Typography>
            </Box>
          </Box>

          <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap alignItems="center">
            <Button
              variant="contained"
              startIcon={<PersonAddIcon />}
              onClick={() => {
                setSelectedIds([]);
                setPopSearch("");
                setPopGrade("All");
                setDialogOpen(true);
              }}
              sx={{
                borderRadius: 2.5,
                fontWeight: 700,
                bgcolor: "#ea580c",
                "&:hover": { bgcolor: "#c2410c" },
              }}
            >
              Add Students
            </Button>
            <TextField
              size="small"
              placeholder="Search name or ADM #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ minWidth: 190 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
            <FormControl size="small" sx={{ minWidth: 135 }}>
              <InputLabel>Grade</InputLabel>
              <Select
                value={gradeFilter}
                label="Grade"
                onChange={(e) => setGradeFilter(e.target.value)}
              >
                <MenuItem value="All">All Grades</MenuItem>
                {availableGrades.map((g) => (
                  <MenuItem key={g} value={g}>
                    {g}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </Box>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow
                sx={{
                  "& th": {
                    bgcolor: "#fff7ed",
                    color: "#64748b",
                    fontWeight: 700,
                    fontSize: "0.74rem",
                    letterSpacing: 0.4,
                    py: 1.5,
                  },
                }}
              >
                <TableCell>STUDENT</TableCell>
                <TableCell>GRADE</TableCell>
                <TableCell>ADM NUMBER</TableCell>
                {!isLunch && <TableCell>ROUTE / STAGE</TableCell>}
                <TableCell align="right">TERM FEE</TableCell>
                <TableCell align="right">PAID</TableCell>
                <TableCell align="right">PENDING</TableCell>
                <TableCell align="center">STATUS</TableCell>
                <TableCell align="right">ACTION</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredOpted.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={isLunch ? 8 : 9}
                    align="center"
                    sx={{ py: 5, color: "text.secondary" }}
                  >
                    No students enrolled in optional {isLunch ? "Lunch" : "Transport"} yet. Click{" "}
                    <strong>&ldquo;Add Students&rdquo;</strong> to select students from the school population.
                  </TableCell>
                </TableRow>
              ) : (
                filteredOpted.map((s) => {
                  const status = getItemStatus(s);
                  const stStyle = STATUS_STYLE[status];
                  return (
                    <TableRow key={s.studentId} hover>
                      <TableCell>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                          <Avatar
                            src={getPhotoUrl(s.photoUrl)}
                            alt={s.name}
                            imgProps={{
                              crossOrigin: "anonymous",
                              onError: (e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = DEFAULT_AVATAR;
                              },
                            }}
                            sx={{ width: 34, height: 34, bgcolor: "#f97316", fontSize: "0.85rem", fontWeight: 700 }}
                          >
                            {(s.name || "S")[0]}
                          </Avatar>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {s.name}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{s.grade}</TableCell>
                      <TableCell sx={{ fontFamily: "monospace", color: "#475569" }}>
                        {s.admissionNumber || "—"}
                      </TableCell>
                      {!isLunch && (
                        <TableCell>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                            <Typography variant="body2" color={s.transportRoute ? "text.primary" : "text.secondary"}>
                              {s.transportRoute || "—"}
                            </Typography>
                            <IconButton
                              size="small"
                              onClick={() => {
                                setRouteEditStudent(s);
                                setRouteEditValue(s.transportRoute || "");
                              }}
                            >
                              <EditIcon sx={{ fontSize: 15 }} />
                            </IconButton>
                          </Box>
                        </TableCell>
                      )}
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {formatKES(s[dueKey])}
                      </TableCell>
                      <TableCell align="right" sx={{ color: "#16a34a", fontWeight: 700 }}>
                        {formatKES(s[paidKey])}
                      </TableCell>
                      <TableCell align="right" sx={{ color: "#dc2626", fontWeight: 700 }}>
                        {formatKES(s[pendingKey])}
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={status}
                          sx={{ bgcolor: stStyle.bg, color: stStyle.color, fontWeight: 700, fontSize: "0.72rem" }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        {status === "Paid" || Number(s[pendingKey] || 0) <= 0 ? (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => onCollect(s.studentId, service)}
                            sx={{
                              borderRadius: 5,
                              fontWeight: 700,
                              px: 2,
                              mr: 0.5,
                              borderColor: "#86efac",
                              color: "#15803d",
                              bgcolor: "#f0fdf4",
                              "&:hover": {
                                borderColor: "#16a34a",
                                bgcolor: "#dcfce7",
                              },
                            }}
                          >
                            View
                          </Button>
                        ) : (
                          <Button
                            size="small"
                            variant="contained"
                            onClick={() => onCollect(s.studentId, service)}
                            sx={{
                              borderRadius: 5,
                              fontWeight: 700,
                              px: 2,
                              mr: 0.5,
                              bgcolor: "#f97316",
                              "&:hover": { bgcolor: "#ea580c" },
                            }}
                          >
                            Collect
                          </Button>
                        )}
                        <Tooltip title="Remove from list">
                          <IconButton size="small" color="error" onClick={() => handleRemove(s)}>
                            <RemoveCircleOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Add Students from Population Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => !submitting && setDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 800 }}>
          Add Students to Optional {isLunch ? "Lunch" : "Transport"} ({term} {year})
          <IconButton onClick={() => setDialogOpen(false)} disabled={submitting}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2 }}>
          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
            <TextField
              size="small"
              placeholder="Search student name or ADM #..."
              value={popSearch}
              onChange={(e) => setPopSearch(e.target.value)}
              sx={{ flex: "1 1 220px" }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
            <FormControl size="small" sx={{ minWidth: 145 }}>
              <InputLabel>Grade</InputLabel>
              <Select
                value={popGrade}
                label="Grade"
                onChange={(e) => setPopGrade(e.target.value)}
              >
                <MenuItem value="All">All Grades</MenuItem>
                {availableGrades.map((g) => (
                  <MenuItem key={g} value={g}>
                    {g}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {!isLunch && (
              <TextField
                size="small"
                label="Route / Stage (Optional)"
                placeholder="e.g. Town Stage"
                value={routeInput}
                onChange={(e) => setRouteInput(e.target.value)}
                sx={{ minWidth: 180 }}
              />
            )}
          </Stack>

          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
            <Button size="small" onClick={toggleSelectAllFiltered} disabled={filteredPopulation.length === 0}>
              {filteredPopulation.length > 0 &&
              filteredPopulation.every((s) => selectedIds.includes(s.studentId))
                ? "Unselect All Shown"
                : `Select All Shown (${filteredPopulation.length})`}
            </Button>
            <Chip
              size="small"
              label={`${selectedIds.length} selected`}
              color={selectedIds.length > 0 ? "warning" : "default"}
              sx={{ fontWeight: 700 }}
            />
          </Box>

          <TableContainer sx={{ maxHeight: 340, border: "1px solid #e2e8f0", borderRadius: 2 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow sx={{ "& th": { bgcolor: "#f8fafc", fontWeight: 700 } }}>
                  <TableCell padding="checkbox" />
                  <TableCell>Student</TableCell>
                  <TableCell>Grade</TableCell>
                  <TableCell>ADM #</TableCell>
                  <TableCell align="right">{isLunch ? "Lunch Fee" : "Transport Fee"}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredPopulation.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4, color: "text.secondary" }}>
                      {notOptedInStudents.length === 0
                        ? "Every student in the school is already enrolled!"
                        : "No matching students found."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPopulation.map((s) => {
                    const checked = selectedIds.includes(s.studentId);
                    return (
                      <TableRow
                        key={s.studentId}
                        hover
                        onClick={() => toggleSelect(s.studentId)}
                        sx={{ cursor: "pointer" }}
                        selected={checked}
                      >
                        <TableCell padding="checkbox">
                          <Checkbox checked={checked} />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{s.name}</TableCell>
                        <TableCell>{s.grade}</TableCell>
                        <TableCell sx={{ fontFamily: "monospace" }}>
                          {s.admissionNumber || "—"}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: "#ea580c" }}>
                          {formatKES(isLunch ? s.lunchUnitFee : transportUnitFee)}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDialogOpen(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleBulkAdd}
            disabled={submitting || selectedIds.length === 0}
            sx={{ bgcolor: "#ea580c", fontWeight: 700, "&:hover": { bgcolor: "#c2410c" } }}
          >
            {submitting
              ? "Adding..."
              : `Add ${selectedIds.length} Student${selectedIds.length === 1 ? "" : "s"}`}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Route Dialog */}
      <Dialog
        open={Boolean(routeEditStudent)}
        onClose={() => setRouteEditStudent(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Update Transport Route</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            {routeEditStudent?.name} ({routeEditStudent?.admissionNumber || "No ADM"})
          </Typography>
          <TextField
            fullWidth
            size="small"
            label="Pickup Route / Stage"
            value={routeEditValue}
            onChange={(e) => setRouteEditValue(e.target.value)}
            placeholder="e.g. Town Stage, Stage 2..."
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setRouteEditStudent(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveRoute}>
            Save Route
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

const GradientCard = ({ label, value, sub, gradient }) => (
  <Box
    sx={{
      p: 2.5,
      borderRadius: 3,
      color: "#fff",
      background: gradient,
      boxShadow: "0 8px 20px rgba(15,23,42,0.12)",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      minHeight: 112,
    }}
  >
    <Typography variant="body2" sx={{ fontWeight: 600, opacity: 0.92 }}>
      {label}
    </Typography>
    <Typography variant="h4" sx={{ fontWeight: 800, my: 0.3, lineHeight: 1.1 }}>
      {value}
    </Typography>
    <Typography variant="caption" sx={{ opacity: 0.88 }}>
      {sub}
    </Typography>
  </Box>
);

export default OptionalServiceTab;
