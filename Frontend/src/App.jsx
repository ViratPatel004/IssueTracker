import { useEffect, useState } from "react";
import axios from "axios";
import { BrowserRouter, Routes, Route, Link, Navigate } from "react-router-dom";
import "./App.css";
import IssueDetails from "./IssueDetails";

const API_URL = "http://localhost:5000/api";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        email,
        password,
      });

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      window.location.href = "/dashboard";
    } catch (error) {
      setError(error.response?.data?.message || "Could not connect to server");
    }
  };

  return (
    <div className="form-container">
      <h2>Login</h2>

      <form onSubmit={handleLogin}>
        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && <p className="error">{error}</p>}

        <button type="submit">Login</button>
      </form>

      <p>
        Don’t have an account? <Link to="/register">Register</Link>
      </p>
    </div>
  );
}

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      await axios.post(`${API_URL}/auth/register`, {
        name,
        email,
        password,
      });

      setMessage("Registration successful. You can now log in.");
    } catch (error) {
      setError(error.response?.data?.message || "Could not connect to server");
    }
  };

  return (
    <div className="form-container">
      <h2>Register</h2>

      <form onSubmit={handleRegister}>
        <label>Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength="8"
          required
        />

        {error && <p className="error">{error}</p>}
        {message && <p>{message}</p>}

        <button type="submit">Register</button>
      </form>

      <p>
        Already have an account? <Link to="/">Login</Link>
      </p>
    </div>
  );
}

function Dashboard() {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [issues, setIssues] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("Medium");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [error, setError] = useState("");

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  // Get all issues the logged-in user is allowed to see
  const fetchIssues = async () => {
    try {
      const response = await axios.get(`${API_URL}/issues`, { headers });
      setIssues(response.data);
      setError("");
    } catch (error) {
      setError(error.response?.data?.message || "Could not load issues");
    }
  };

  useEffect(() => {
    if (token) {
      fetchIssues();
    }
  }, [token]);

  const handleCreateIssue = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await axios.post(
        `${API_URL}/issues`,
        { title, description, priority },
        { headers }
      );

      setTitle("");
      setDescription("");
      setPriority("Medium");
      await fetchIssues();
    } catch (error) {
      setError(error.response?.data?.message || "Could not create issue");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  if (!token) {
    return <Navigate to="/" replace />;
  }

  // Filter the issues already returned by the backend
  const filteredIssues = issues.filter((issue) => {
    const matchesTitle = issue.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesStatus = !statusFilter || issue.status === statusFilter;
    const matchesPriority =
      !priorityFilter || issue.priority === priorityFilter;

    return matchesTitle && matchesStatus && matchesPriority;
  });

  const openCount = issues.filter((issue) => issue.status === "Open").length;
  const progressCount = issues.filter(
    (issue) => issue.status === "In Progress"
  ).length;
  const resolvedCount = issues.filter(
    (issue) => issue.status === "Resolved"
  ).length;

  return (
    <div className="dashboard">
      <div className="header">
        <h2>Issue Tracker</h2>

        <div>
          <span>
            {user.name} ({user.role}){" "}
          </span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </div>

      <h3>Dashboard</h3>

      <div className="counts">
        <div>Total issues: {issues.length}</div>
        <div>Open: {openCount}</div>
        <div>In Progress: {progressCount}</div>
        <div>Resolved: {resolvedCount}</div>
      </div>

      <h3>Create Issue</h3>

      <form className="issue-form" onSubmit={handleCreateIssue}>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        <label htmlFor="priority">Priority</label>
        <select
          id="priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option>Low</option>
          <option>Medium</option>
          <option>High</option>
        </select>

        <button type="submit">Create Issue</button>
      </form>

      {error && <p className="error">{error}</p>}

      <h3>Issues</h3>

      <div className="filters">
        <input
          type="search"
          placeholder="Search by title"
          aria-label="Search by title"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          <option>Open</option>
          <option>In Progress</option>
          <option>Resolved</option>
        </select>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="">All priorities</option>
          <option>Low</option>
          <option>Medium</option>
          <option>High</option>
        </select>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Assigned To</th>
            </tr>
          </thead>

          <tbody>
            {filteredIssues.map((issue) => (
              <tr key={issue._id}>
                <td>
                  <Link to={`/issues/${issue._id}`}>{issue.title}</Link>
                </td>
                <td>{issue.status}</td>
                <td>{issue.priority}</td>
                <td>{issue.assignedTo?.name || "Unassigned"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredIssues.length === 0 && <p>No issues found.</p>}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/issues/:id" element={<IssueDetails />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;