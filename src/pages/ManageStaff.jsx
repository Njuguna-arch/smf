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
import BadgeIcon from "@mui/icons-material/Badge";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import CoPresentIcon from "@mui/icons-material/CoPresent";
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
  role: "teacher",
  classTeacher: "",
  gender: "",
  dateOfBirth: "",
  photoUrl: "",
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

const ManageStaff = () => {
  const { user } = useContext(UserContext);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search & filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [genderFilter, setGenderFilter] = useState("All");

  // Dialogs
  const [formOpen, setFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [viewStaff, setViewStaff] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const loadStaff = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchUsers();
      const onlyStaff = (Array.isArray(data) ? data : []).filter((u) => {
        const r = String(u.role || "").toLowerCase();
        return r === "teacher" || r === "admin";
      });
      setStaff(onlyStaff);
    } catch (err) {
      console.error("Failed to fetch staff", err);
      setError(err.response?.data?.message || "Failed to load teachers & admins");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const stats = useMemo(() => {
    let teachers = 0;
    let admins = 0;
    const assignedClasses = new Set();
    staff.forEach((s) => {
      const r = String(s.role || "").toLowerCase();
      if (r === "teacher") {
        teachers++;
        if (s.classTeacher && s.classTeacher !== "null") {
          assignedClasses.add(s.classTeacher.trim());
        }
      } else if (r === "admin") {
        admins++;
      }
    });
    return {
      total: staff.length,
      teachers,
      admins,
      assignedClasses: assignedClasses.size,
    };
  }, [staff]);

  const availableClasses = useMemo(() => {
    const set = new Set(DEFAULT_GRADES);
    staff.forEach((s) => {
      if (s.classTeacher && s.classTeacher !== "null") {
        set.add(s.classTeacher.trim());
      }
    });
    const getOrder = (g = "") => {
      const lower = String(g || "").toLowerCase();
      if (lower === "play group" || lower === "playgroup") return 0;
      if (/^pp\s*1$/i.test(g)) return 1;
      if (/^pp\s*2$/i.test(g)) return 2;
      const m = lower.match(/\d+/);
      return m ? 10 + parseInt(m[0], 10) : 500;
    };
    return Array.from(set).sort((a, b) => {
      const oa = getOrder(a);
      const ob = getOrder(b);
      if (oa !== ob) return oa - ob;
      return a.localeCompare(b, undefined, { numeric: true });
    });
  }, [staff]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((s) => {
      if (roleFilter !== "All") {
        if (String(s.role || "").toLowerCase() !== roleFilter.toLowerCase()) {
          return false;
        }
      }
      if (genderFilter !== "All") {
        if (String(s.gender || "").toLowerCase() !== genderFilter.toLowerCase()) {
          return false;
        }
      }
      if (!q) return true;
      return (
        (s.name || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q) ||
        (s.role || "").toLowerCase().includes(q) ||
        (s.classTeacher || "").toLowerCase().includes(q)
      );
    });
  }, [staff, search, roleFilter, genderFilter]);

  const openAddDialog = () => {
    setEditingStaff(null);
    setFormData(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  };

  const openEditDialog = (member) => {
    setEditingStaff(member);
    setFormData({
      name: member.name || "",
      email: member.email || "",
      password: "",
      role: String(member.role || "teacher").toLowerCase(),
      classTeacher:
        member.classTeacher && member.classTeacher !== "null"
          ? member.classTeacher
          : "",
      gender: String(member.gender || "").toLowerCase(),
      dateOfBirth: formatDateInput(member.dateOfBirth),
      photoUrl: member.photoUrl || "",
    });
    setFormError("");
    setFormOpen(true);
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    setFormError("");

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const password = formData.password.trim();
    const role = formData.role.toLowerCase();
    const classTeacher = formData.classTeacher.trim();

    if (!name || !email) {
      setFormError("Name and Email are required.");
      return;
    }
    if (!editingStaff && !password) {
      setFormError("Password is required when adding a new staff member.");
      return;
    }
    if (role === "teacher" && !classTeacher) {
      setFormError("Assigned Class is required for teachers.");
      return;
    }

    const payload = {
      name,
      email,
      role,
      classTeacher: role === "teacher" ? classTeacher : "",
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
      if (editingStaff) {
        const updated = await updateUser(editingStaff._id, payload);
        setStaff((prev) =>
          prev.map((s) => (s._id === editingStaff._id ? updated : s))
        );
        setToast({
          open: true,
          message: `Updated ${updated.name} successfully`,
          severity: "success",
        });
      } else {
        const created = await addUser(payload);
        setStaff((prev) =>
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
      console.error("Save staff error:", err);
      const msg =
        err.response?.data?.message ||
        (err.response?.data?.error
          ? JSON.stringify(err.response.data.error)
          : err.message);
      setFormError(msg || "Failed to save staff member.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUser(deleteTarget._id);
      setStaff((prev) => prev.filter((s) => s._id !== deleteTarget._id));
      setToast({
        open: true,
        message: `Deleted ${deleteTarget.name}`,
        severity: "info",
      });
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete staff error:", err);
      setToast({
        open: true,
        message: err.response?.data?.message || "Failed to delete staff member",
        severity: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCSV = () => {
    const headers = ["Name", "Email", "Role", "Assigned Class", "Gender", "Date of Birth"];
    const rows = filteredStaff.map((s) => [
      s.name || "",
      s.email || "",
      s.role || "",
      s.classTeacher || "",
      s.gender || "",
      formatDisplayDate(s.dateOfBirth),
    ]);
    downloadCSV("teachers_and_admins.csv", headers, rows);
  };

  const hasActiveFilters =
    Boolean(search.trim()) || roleFilter !== "All" || genderFilter !== "All";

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
            Teachers &amp; Admins
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage teaching staff, assigned classes, and school administrators.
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

      {/* Top Action Bar: Add button on Top Left */}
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
          Add Teacher / Admin
        </Button>

        <Button
          variant="outlined"
          color="primary"
          startIcon={<DownloadIcon />}
          onClick={handleExportCSV}
          disabled={filteredStaff.length === 0}
        >
          Export CSV
        </Button>
      </Box>

      {/* Staff Summary Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
          gap: 2,
          mb: 2.5,
        }}
      >
        <StatCard
          label="Total Staff"
          value={stats.total}
          gradient="linear-gradient(135deg, #22c55e 0%, #16a34a 100%)"
          icon={<BadgeIcon />}
        />
        <StatCard
          label="Teachers"
          value={stats.teachers}
          gradient="linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)"
          icon={<CoPresentIcon />}
        />
        <StatCard
          label="Admins"
          value={stats.admins}
          gradient="linear-gradient(135deg, #fb923c 0%, #ea580c 100%)"
          icon={<AdminPanelSettingsIcon />}
        />
        <StatCard
          label="Classes Covered"
          value={stats.assignedClasses}
          gradient="linear-gradient(135deg, #22d3ee 0%, #0284c7 100%)"
          icon={<SchoolIcon />}
        />
      </Box>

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
          placeholder="Search name, email, role, or assigned class..."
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
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Role</InputLabel>
          <Select
            value={roleFilter}
            label="Role"
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <MenuItem value="All">All Roles</MenuItem>
            <MenuItem value="teacher">Teacher</MenuItem>
            <MenuItem value="admin">Admin</MenuItem>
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
              setRoleFilter("All");
              setGenderFilter("All");
            }}
          >
            Reset
          </Button>
        )}
        <Chip
          size="small"
          label={`${filteredStaff.length} shown`}
          variant="outlined"
          sx={{ fontWeight: 600 }}
        />
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Staff Table */}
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
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow
                  sx={{ "& th": { bgcolor: "#f5f7f8", fontWeight: 700, py: 1.5 } }}
                >
                  <TableCell width={44}>#</TableCell>
                  <TableCell>Staff Member</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Assigned Class</TableCell>
                  <TableCell>Gender</TableCell>
                  <TableCell>Date of Birth</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredStaff.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      align="center"
                      sx={{ py: 5, color: "text.secondary" }}
                    >
                      {staff.length === 0
                        ? 'No teachers or admins added yet. Click "Add Teacher / Admin" above.'
                        : "No staff members match your search or filter criteria."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStaff.map((s, idx) => {
                    const isAdmin = String(s.role || "").toLowerCase() === "admin";
                    return (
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
                        <TableCell>
                          <Chip
                            size="small"
                            label={isAdmin ? "Admin" : "Teacher"}
                            color={isAdmin ? "success" : "primary"}
                            sx={{ fontWeight: 700 }}
                          />
                        </TableCell>
                        <TableCell>
                          {s.classTeacher && s.classTeacher !== "null" ? (
                            <Chip
                              size="small"
                              label={s.classTeacher}
                              variant="outlined"
                              color="primary"
                              sx={{ fontWeight: 600 }}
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
                        <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                          <Tooltip title="View Details">
                            <IconButton
                              size="small"
                              color="info"
                              onClick={() => setViewStaff(s)}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Edit">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => openEditDialog(s)}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete">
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
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Add / Edit Staff Dialog */}
      <Dialog
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSaveStaff}>
          <DialogTitle
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontWeight: 800,
            }}
          >
            {editingStaff ? "Edit Staff Member" : "Add Teacher / Admin"}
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
              <FormControl fullWidth required>
                <InputLabel>Role</InputLabel>
                <Select
                  value={formData.role}
                  label="Role"
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                  }
                >
                  <MenuItem value="teacher">Teacher</MenuItem>
                  <MenuItem value="admin">Admin</MenuItem>
                </Select>
              </FormControl>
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
                  editingStaff
                    ? "New Password (leave blank to keep)"
                    : "Password"
                }
                type="password"
                required={!editingStaff}
                fullWidth
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
              />
              {formData.role === "teacher" && (
                <FormControl fullWidth required>
                  <InputLabel>Assigned Class</InputLabel>
                  <Select
                    value={formData.classTeacher}
                    label="Assigned Class"
                    onChange={(e) =>
                      setFormData({ ...formData, classTeacher: e.target.value })
                    }
                  >
                    <MenuItem value="">
                      <em>Select Class</em>
                    </MenuItem>
                    {availableClasses.map((g) => (
                      <MenuItem key={g} value={g}>
                        {g}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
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
                placeholder="e.g. teacher.jpg or https://..."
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
              sx={{ fontWeight: 700 }}
            >
              {saving
                ? "Saving..."
                : editingStaff
                ? "Save Changes"
                : "Add Staff Member"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* View Staff Profile Dialog */}
      <Dialog
        open={Boolean(viewStaff)}
        onClose={() => setViewStaff(null)}
        maxWidth="xs"
        fullWidth
      >
        {viewStaff && (
          <>
            <DialogTitle
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontWeight: 800,
              }}
            >
              Staff Profile
              <IconButton onClick={() => setViewStaff(null)}>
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
                  src={getPhotoUrl(viewStaff.photoUrl)}
                  alt={viewStaff.name}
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
                    border: "3px solid #1565c0",
                  }}
                />
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  {viewStaff.name}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 0.75 }}>
                  <Chip
                    size="small"
                    label={
                      String(viewStaff.role || "").toLowerCase() === "admin"
                        ? "Admin"
                        : "Teacher"
                    }
                    color={
                      String(viewStaff.role || "").toLowerCase() === "admin"
                        ? "success"
                        : "primary"
                    }
                    sx={{ fontWeight: 700 }}
                  />
                  {viewStaff.classTeacher &&
                    viewStaff.classTeacher !== "null" && (
                      <Chip
                        size="small"
                        label={viewStaff.classTeacher}
                        variant="outlined"
                        color="primary"
                        sx={{ fontWeight: 700 }}
                      />
                    )}
                </Stack>
              </Box>

              <Stack spacing={1.2}>
                <DetailRow label="Email" value={viewStaff.email} />
                <DetailRow
                  label="Assigned Class"
                  value={
                    viewStaff.classTeacher && viewStaff.classTeacher !== "null"
                      ? viewStaff.classTeacher
                      : "—"
                  }
                />
                <DetailRow label="Gender" value={viewStaff.gender} capitalize />
                <DetailRow
                  label="Date of Birth"
                  value={formatDisplayDate(viewStaff.dateOfBirth)}
                />
                <DetailRow label="School Code" value={viewStaff.schoolCode} />
              </Stack>
            </DialogContent>
            <Divider />
            <DialogActions sx={{ px: 3, py: 1.75 }}>
              <Button onClick={() => setViewStaff(null)}>Close</Button>
              <Button
                variant="contained"
                startIcon={<EditIcon />}
                onClick={() => {
                  const target = viewStaff;
                  setViewStaff(null);
                  openEditDialog(target);
                }}
              >
                Edit Staff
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
        <DialogTitle sx={{ fontWeight: 800 }}>Delete Staff Member?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Are you sure you want to delete{" "}
            <strong>{deleteTarget?.name}</strong> ({deleteTarget?.role})? This
            action cannot be undone.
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

export default ManageStaff;
