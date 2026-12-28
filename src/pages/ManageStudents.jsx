import React, { useEffect, useState, useContext, useMemo } from "react";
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
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  CircularProgress,
  Alert,
  Snackbar,
} from "@mui/material";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import SearchIcon from "@mui/icons-material/Search";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import CloseIcon from "@mui/icons-material/Close";
import SchoolIcon from "@mui/icons-material/School";
import GroupsIcon from "@mui/icons-material/Groups";
import MaleIcon from "@mui/icons-material/Male";
import FemaleIcon from "@mui/icons-material/Female";
import FilterAltOffIcon from "@mui/icons-material/FilterAltOff";
import DownloadIcon from "@mui/icons-material/Download";
import {
  fetchUsers,
  addUser,
  updateUser,
  deleteUser,
} from "../services/adminService";
import { downloadCSV } from "../services/attendanceService";
import { UserContext } from "../context/UserContext";
import { getPhotoUrl, DEFAULT_AVATAR } from "../config";

const DEFAULT_GRADES = [
  "Play Group",
  "PP 1",
  "PP 2",
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
];

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  admissionNumber: "",
  grade: "",
  classTeacher: "",
  gender: "",
  dateOfBirth: "",
  photoUrl: "",
};

const normalizeGrade = (raw = "") => {
  const trimmed = String(raw || "").replace(/\s+/g, " ").trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  if (lower === "play group" || lower === "playgroup" || lower === "pg") {
    return "Play Group";
  }
  if (/^pp\s*1$/i.test(trimmed)) return "PP 1";
  if (/^pp\s*2$/i.test(trimmed)) return "PP 2";
  const clean = trimmed.replace(/^grade\s*/i, "").trim();
  return clean ? `Grade ${clean}` : "";
};

const getGradeSortOrder = (grade = "") => {
  const lower = String(grade || "").toLowerCase();
  if (lower === "play group") return 0;
  if (lower === "pp 1") return 1;
  if (lower === "pp 2") return 2;
  if (lower === "unassigned") return 9999;
  const match = lower.match(/\d+/);
  if (match) return 10 + parseInt(match[0], 10);
  return 500;
};

const formatDateInput = (value) => {
  if (!value) return "";
  const dt = new Date(value);
  if (isNaN(dt.getTime())) return "";
  return dt.toISOString().slice(0, 10);
};

const formatDisplayDate = (value) => {
  if (!value) return "—";
  const dt = new Date(value);
  if (isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const ManageStudents = () => {
  const { user } = useContext(UserContext);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search & filters
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("All");
  const [genderFilter, setGenderFilter] = useState("All");

  // Dialogs
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [viewStudent, setViewStudent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const loadStudents = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchUsers();
      const onlyStudents = (Array.isArray(data) ? data : []).filter(
        (u) => String(u.role || "").toLowerCase() === "student"
      );
      setStudents(onlyStudents);
    } catch (err) {
      console.error("Failed to fetch students", err);
      setError(err.response?.data?.message || "Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  // Build sorted grade list combining defaults + actual student grades
  const availableGrades = useMemo(() => {
    const set = new Set(DEFAULT_GRADES);
    students.forEach((s) => {
      const norm = normalizeGrade(s.grade);
      if (norm) set.add(norm);
    });
    return Array.from(set).sort((a, b) => {
      const oa = getGradeSortOrder(a);
      const ob = getGradeSortOrder(b);
      if (oa !== ob) return oa - ob;
      return a.localeCompare(b, undefined, { numeric: true });
    });
  }, [students]);

  // Enrollment stats
  const enrollment = useMemo(() => {
    const byGradeMap = new Map();
    let male = 0;
    let female = 0;

    students.forEach((s) => {
      const g = normalizeGrade(s.grade) || "Unassigned";
      byGradeMap.set(g, (byGradeMap.get(g) || 0) + 1);
      const gen = String(s.gender || "").toLowerCase();
      if (gen === "male") male++;
      else if (gen === "female") female++;
    });

    const byGrade = Array.from(byGradeMap.entries())
      .map(([grade, count]) => ({ grade, count }))
      .sort((a, b) => {
        const oa = getGradeSortOrder(a.grade);
        const ob = getGradeSortOrder(b.grade);
        if (oa !== ob) return oa - ob;
        return a.grade.localeCompare(b.grade, undefined, { numeric: true });
      });

    const activeGradesCount = byGrade.filter((g) => g.grade !== "Unassigned").length;

    return {
      total: students.length,
      male,
      female,
      activeGradesCount,
      byGrade,
    };
  }, [students]);

  // Filtered students
  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (gradeFilter !== "All") {
        const sg = normalizeGrade(s.grade) || "Unassigned";
        if (sg !== gradeFilter) return false;
      }
      if (genderFilter !== "All") {
        if (String(s.gender || "").toLowerCase() !== genderFilter.toLowerCase()) {
          return false;
        }
      }
      if (!q) return true;
      return (
        (s.name || "").toLowerCase().includes(q) ||
        (s.admissionNumber || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q) ||
        (s.classTeacher || "").toLowerCase().includes(q) ||
        (s.grade || "").toLowerCase().includes(q)
      );
    });
  }, [students, search, gradeFilter, genderFilter]);

  const openAddDialog = () => {
    setEditingStudent(null);
    setFormData(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  };

  const openEditDialog = (student) => {
    setEditingStudent(student);
    setFormData({
      name: student.name || "",
      email: student.email || "",
      password: "",
      admissionNumber: student.admissionNumber || "",
      grade: normalizeGrade(student.grade) || student.grade || "",
      classTeacher: student.classTeacher || "",
      gender: String(student.gender || "").toLowerCase(),
      dateOfBirth: formatDateInput(student.dateOfBirth),
      photoUrl: student.photoUrl || "",
    });
    setFormError("");
    setFormOpen(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    setFormError("");

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const admissionNumber = formData.admissionNumber.trim().toUpperCase();
    const password = formData.password.trim();

    if (!name || !email || !admissionNumber) {
      setFormError("Name, Email, and Admission Number are required.");
      return;
    }
    if (!editingStudent && !password) {
      setFormError("Password is required when adding a new student.");
      return;
    }

    const payload = {
      name,
      email,
      role: "student",
      admissionNumber,
      grade: formData.grade.trim(),
      classTeacher: formData.classTeacher.trim(),
      gender: formData.gender || undefined,
      dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth) : undefined,
      photoUrl: formData.photoUrl.trim(),
      schoolCode: user?.schoolCode || undefined,
    };
    if (password) {
      payload.password = password;
    }

    setSaving(true);
    try {
      if (editingStudent) {
        const updated = await updateUser(editingStudent._id, payload);
        setStudents((prev) =>
          prev.map((s) => (s._id === editingStudent._id ? updated : s))
        );
        setToast({
          open: true,
          message: `Updated ${updated.name} successfully`,
          severity: "success",
        });
      } else {
        const created = await addUser(payload);
        setStudents((prev) =>
          [...prev, created].sort((a, b) =>
            (a.name || "").localeCompare(b.name || "")
          )
        );
        setToast({
          open: true,
          message: `Added ${created.name} successfully`,
          severity: "success",
        });
      }
      setFormOpen(false);
    } catch (err) {
      console.error("Save student error:", err);
      const msg =
        err.response?.data?.message ||
        (err.response?.data?.error
          ? JSON.stringify(err.response.data.error)
          : err.message);
      setFormError(msg || "Failed to save student.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUser(deleteTarget._id);
      setStudents((prev) => prev.filter((s) => s._id !== deleteTarget._id));
      setToast({
        open: true,
        message: `Deleted ${deleteTarget.name}`,
        severity: "info",
      });
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete student error:", err);
      setToast({
        open: true,
        message: err.response?.data?.message || "Failed to delete student",
        severity: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "Admission No",
      "Name",
      "Email",
      "Grade",
      "Gender",
      "Date of Birth",
      "Class Teacher",
    ];
    const rows = filteredStudents.map((s) => [
      s.admissionNumber || "",
      s.name || "",
      s.email || "",
      normalizeGrade(s.grade) || s.grade || "",
      s.gender || "",
      formatDisplayDate(s.dateOfBirth),
      s.classTeacher || "",
    ]);
    downloadCSV("students_enrollment.csv", headers, rows);
  };

  const hasActiveFilters =
    Boolean(search.trim()) || gradeFilter !== "All" || genderFilter !== "All";

  return (
    <Box sx={{ maxWidth: 1360, mx: "auto", pb: 4 }}>
      {/* Top Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 1.5,
          mb: 2.5,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: "#0f172a" }}>
            Students
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage student enrollment, profiles, and class assignments.
          </Typography>
        </Box>
        {user?.schoolCode && (
          <Chip
            icon={<SchoolIcon />}
            label={`School: ${user.schoolCode}`}
            color="success"
            variant="outlined"
            sx={{ fontWeight: 700 }}
          />
        )}
      </Box>

      {/* Top Action Bar: Add Student Button on the Top Left */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 1.5,
          mb: 2.5,
        }}
      >
        <Button
          variant="contained"
          size="large"
          startIcon={<PersonAddIcon />}
          onClick={openAddDialog}
          sx={{
            px: 3,
            py: 1.2,
            borderRadius: 2.5,
            fontWeight: 700,
            background: "linear-gradient(135deg, #fb923c 0%, #ea580c 100%)",
            boxShadow: "0 6px 16px rgba(234,88,12,0.25)",
            "&:hover": {
              background: "linear-gradient(135deg, #f97316 0%, #c2410c 100%)",
            },
          }}
        >
          Add Student
        </Button>

        <Button
          variant="outlined"
          color="success"
          startIcon={<DownloadIcon />}
          onClick={handleExportCSV}
          disabled={filteredStudents.length === 0}
        >
          Export CSV
        </Button>
      </Box>

      {/* Enrollment Display Below */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
          gap: 2,
          mb: 2,
        }}
      >
        <StatCard
          label="Total Enrolled"
          value={enrollment.total}
          gradient="linear-gradient(135deg, #22c55e 0%, #16a34a 100%)"
          icon={<GroupsIcon />}
        />
        <StatCard
          label="Active Grades"
          value={enrollment.activeGradesCount}
          gradient="linear-gradient(135deg, #fb923c 0%, #ea580c 100%)"
          icon={<SchoolIcon />}
        />
        <StatCard
          label="Male Students"
          value={enrollment.male}
          gradient="linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)"
          icon={<MaleIcon />}
        />
        <StatCard
          label="Female Students"
          value={enrollment.female}
          gradient="linear-gradient(135deg, #22d3ee 0%, #0284c7 100%)"
          icon={<FemaleIcon />}
        />
      </Box>

      {/* Per-Grade Enrollment Breakdown Pills */}
      {enrollment.byGrade.length > 0 && (
        <Paper
          elevation={0}
          sx={{
            p: 1.75,
            mb: 2.5,
            borderRadius: 2.5,
            border: "1px solid #e0e0e0",
            bgcolor: "#fff",
          }}
        >
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              color: "#546e7a",
              textTransform: "uppercase",
              letterSpacing: 0.5,
              display: "block",
              mb: 1,
            }}
          >
            Enrollment by Grade (Click to filter)
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip
              label={`All (${enrollment.total})`}
              clickable
              color={gradeFilter === "All" ? "success" : "default"}
              variant={gradeFilter === "All" ? "filled" : "outlined"}
              onClick={() => setGradeFilter("All")}
              sx={{ fontWeight: 700 }}
            />
            {enrollment.byGrade.map((g) => (
              <Chip
                key={g.grade}
                label={`${g.grade} (${g.count})`}
                clickable
                color={gradeFilter === g.grade ? "success" : "default"}
                variant={gradeFilter === g.grade ? "filled" : "outlined"}
                onClick={() =>
                  setGradeFilter(gradeFilter === g.grade ? "All" : g.grade)
                }
                sx={{ fontWeight: 600 }}
              />
            ))}
          </Stack>
        </Paper>
      )}

      {/* Search & Filter Bar */}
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
          gap: 1.5,
        }}
      >
        <TextField
          size="small"
          placeholder="Search name, admission #, email, or teacher..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ flex: "1 1 280px" }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
          }}
        />
        <FormControl size="small" sx={{ minWidth: 150 }}>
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
            {enrollment.byGrade.some((g) => g.grade === "Unassigned") && (
              <MenuItem value="Unassigned">Unassigned</MenuItem>
            )}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 135 }}>
          <InputLabel>Gender</InputLabel>
          <Select
            value={genderFilter}
            label="Gender"
            onChange={(e) => setGenderFilter(e.target.value)}
          >
            <MenuItem value="All">All</MenuItem>
            <MenuItem value="male">Male</MenuItem>
            <MenuItem value="female">Female</MenuItem>
            <MenuItem value="other">Other</MenuItem>
          </Select>
        </FormControl>
        {hasActiveFilters && (
          <Button
            size="small"
            variant="text"
            color="error"
            startIcon={<FilterAltOffIcon />}
            onClick={() => {
              setSearch("");
              setGradeFilter("All");
              setGenderFilter("All");
            }}
          >
            Reset
          </Button>
        )}
        <Chip
          size="small"
          label={`${filteredStudents.length} shown`}
          variant="outlined"
          sx={{ fontWeight: 600 }}
        />
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Students Table */}
      <Paper
        elevation={0}
        sx={{
          borderRadius: 2.5,
          border: "1px solid #e0e0e0",
          bgcolor: "#fff",
          overflow: "hidden",
        }}
      >
        {loading ? (
          <Box sx={{ py: 6, textAlign: "center" }}>
            <CircularProgress color="success" />
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow
                  sx={{ "& th": { bgcolor: "#f5f7f8", fontWeight: 700, py: 1.5 } }}
                >
                  <TableCell width={44}>#</TableCell>
                  <TableCell>Student</TableCell>
                  <TableCell>Admission #</TableCell>
                  <TableCell>Grade</TableCell>
                  <TableCell>Gender</TableCell>
                  <TableCell>Date of Birth</TableCell>
                  <TableCell>Class Teacher</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredStudents.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      align="center"
                      sx={{ py: 5, color: "text.secondary" }}
                    >
                      {students.length === 0
                        ? 'No students enrolled yet. Click "Add Student" above to enroll your first student.'
                        : "No students match your search or filter criteria."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStudents.map((s, idx) => (
                    <TableRow key={s._id} hover>
                      <TableCell sx={{ color: "text.secondary", fontWeight: 600 }}>
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.4 }}>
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
                            sx={{ width: 38, height: 38 }}
                          />
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                              {s.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {s.email || "—"}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "#37474f" }}>
                        {s.admissionNumber || "—"}
                      </TableCell>
                      <TableCell>
                        {s.grade ? (
                          <Chip
                            size="small"
                            label={normalizeGrade(s.grade) || s.grade}
                            color="success"
                            variant="outlined"
                            sx={{ fontWeight: 700 }}
                          />
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell sx={{ textTransform: "capitalize" }}>
                        {s.gender || "—"}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {formatDisplayDate(s.dateOfBirth)}
                      </TableCell>
                      <TableCell>{s.classTeacher || "—"}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        <Tooltip title="View Student">
                          <IconButton
                            size="small"
                            color="info"
                            onClick={() => setViewStudent(s)}
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit Student">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => openEditDialog(s)}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Student">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setDeleteTarget(s)}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Add / Edit Student Dialog */}
      <Dialog
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSaveStudent}>
          <DialogTitle
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontWeight: 800,
            }}
          >
            {editingStudent ? "Edit Student" : "Add New Student"}
            <IconButton onClick={() => setFormOpen(false)} disabled={saving}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <Divider />
          <DialogContent sx={{ pt: 2.5 }}>
            {formError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {formError}
              </Alert>
            )}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 2,
              }}
            >
              <TextField
                label="Full Name"
                required
                fullWidth
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
              <TextField
                label="Admission Number"
                required
                fullWidth
                value={formData.admissionNumber}
                onChange={(e) =>
                  setFormData({ ...formData, admissionNumber: e.target.value })
                }
              />
              <TextField
                label="Email"
                type="email"
                required
                fullWidth
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
              />
              <TextField
                label={
                  editingStudent
                    ? "New Password (leave blank to keep)"
                    : "Password"
                }
                type="password"
                required={!editingStudent}
                fullWidth
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
              />
              <FormControl fullWidth>
                <InputLabel>Grade / Class</InputLabel>
                <Select
                  value={formData.grade}
                  label="Grade / Class"
                  onChange={(e) =>
                    setFormData({ ...formData, grade: e.target.value })
                  }
                >
                  <MenuItem value="">
                    <em>Select Grade</em>
                  </MenuItem>
                  {availableGrades.map((g) => (
                    <MenuItem key={g} value={g}>
                      {g}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Class Teacher"
                fullWidth
                value={formData.classTeacher}
                onChange={(e) =>
                  setFormData({ ...formData, classTeacher: e.target.value })
                }
              />
              <FormControl fullWidth>
                <InputLabel>Gender</InputLabel>
                <Select
                  value={formData.gender}
                  label="Gender"
                  onChange={(e) =>
                    setFormData({ ...formData, gender: e.target.value })
                  }
                >
                  <MenuItem value="">
                    <em>Select Gender</em>
                  </MenuItem>
                  <MenuItem value="male">Male</MenuItem>
                  <MenuItem value="female">Female</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </Select>
              </FormControl>
              <TextField
                label="Date of Birth"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={formData.dateOfBirth}
                onChange={(e) =>
                  setFormData({ ...formData, dateOfBirth: e.target.value })
                }
              />
              <TextField
                label="Photo Filename or URL (Optional)"
                fullWidth
                sx={{ gridColumn: { sm: "1 / -1" } }}
                placeholder="e.g. alice.jpg or https://..."
                value={formData.photoUrl}
                onChange={(e) =>
                  setFormData({ ...formData, photoUrl: e.target.value })
                }
              />
            </Box>
          </DialogContent>
          <Divider />
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={saving}
              sx={{
                fontWeight: 700,
                bgcolor: "#155809",
                "&:hover": { bgcolor: "#0d3d07" },
              }}
            >
              {saving
                ? "Saving..."
                : editingStudent
                ? "Save Changes"
                : "Enroll Student"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* View Student Profile Dialog */}
      <Dialog
        open={Boolean(viewStudent)}
        onClose={() => setViewStudent(null)}
        maxWidth="xs"
        fullWidth
      >
        {viewStudent && (
          <>
            <DialogTitle
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontWeight: 800,
              }}
            >
              Student Profile
              <IconButton onClick={() => setViewStudent(null)}>
                <CloseIcon />
              </IconButton>
            </DialogTitle>
            <Divider />
            <DialogContent sx={{ pt: 3 }}>
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  mb: 2.5,
                }}
              >
                <Avatar
                  src={getPhotoUrl(viewStudent.photoUrl)}
                  alt={viewStudent.name}
                  imgProps={{
                    crossOrigin: "anonymous",
                    onError: (e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = DEFAULT_AVATAR;
                    },
                  }}
                  sx={{
                    width: 84,
                    height: 84,
                    mb: 1.5,
                    border: "3px solid #2e7d32",
                  }}
                />
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  {viewStudent.name}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 0.75 }}>
                  <Chip
                    size="small"
                    label={viewStudent.admissionNumber || "No ADM"}
                    color="success"
                    sx={{ fontWeight: 700 }}
                  />
                  {viewStudent.grade && (
                    <Chip
                      size="small"
                      label={normalizeGrade(viewStudent.grade) || viewStudent.grade}
                      variant="outlined"
                      color="success"
                      sx={{ fontWeight: 700 }}
                    />
                  )}
                </Stack>
              </Box>

              <Stack spacing={1.2}>
                <DetailRow label="Email" value={viewStudent.email} />
                <DetailRow label="Gender" value={viewStudent.gender} capitalize />
                <DetailRow
                  label="Date of Birth"
                  value={formatDisplayDate(viewStudent.dateOfBirth)}
                />
                <DetailRow
                  label="Class Teacher"
                  value={viewStudent.classTeacher}
                />
                <DetailRow label="School Code" value={viewStudent.schoolCode} />
              </Stack>
            </DialogContent>
            <Divider />
            <DialogActions sx={{ px: 3, py: 1.75 }}>
              <Button onClick={() => setViewStudent(null)}>Close</Button>
              <Button
                variant="contained"
                startIcon={<EditIcon />}
                onClick={() => {
                  const target = viewStudent;
                  setViewStudent(null);
                  openEditDialog(target);
                }}
              >
                Edit Student
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Delete Student?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Are you sure you want to delete{" "}
            <strong>{deleteTarget?.name}</strong> (
            {deleteTarget?.admissionNumber || "No ADM"})? This action cannot be
            undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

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
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

const StatCard = ({ label, value, gradient, icon }) => (
  <Box
    sx={{
      p: 2.25,
      borderRadius: 3,
      color: "#fff",
      background: gradient,
      boxShadow: "0 8px 20px rgba(15,23,42,0.12)",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      minHeight: 108,
    }}
  >
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        mb: 0.5,
      }}
    >
      <Typography variant="body2" sx={{ fontWeight: 600, opacity: 0.94 }}>
        {label}
      </Typography>
      <Box sx={{ opacity: 0.9, display: "flex" }}>{icon}</Box>
    </Box>
    <Typography variant="h4" sx={{ fontWeight: 800, color: "#fff", lineHeight: 1.1 }}>
      {value}
    </Typography>
  </Box>
);

const DetailRow = ({ label, value, capitalize }) => (
  <Box
    sx={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      py: 0.75,
      borderBottom: "1px solid #f0f0f0",
    }}
  >
    <Typography variant="caption" sx={{ fontWeight: 700, color: "#607d8b" }}>
      {label}
    </Typography>
    <Typography
      variant="body2"
      sx={{
        fontWeight: 600,
        textTransform: capitalize ? "capitalize" : "none",
      }}
    >
      {value || "—"}
    </Typography>
  </Box>
);

export default ManageStudents;
