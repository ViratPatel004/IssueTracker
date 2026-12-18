import { useEffect, useState } from "react";
import axios from "axios";
import { Link, Navigate, useParams } from "react-router-dom";

const API_URL = "http://localhost:5000/api";

function IssueDetails() {
  const { id } = useParams();

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [issue, setIssue] = useState(null);
  const [members, setMembers] = useState([]);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const fetchIssue = async () => {
    try {
      const response = await axios.get(`${API_URL}/issues/${id}`, {
        headers,
      });

      setIssue(response.data);
      setError("");
    } catch (error) {
      setError(error.response?.data?.message || "Could not load issue");
    }
  };

  const fetchMembers = async () => {
    try {
      const response = await axios.get(`${API_URL}/issues/members`, {
        headers,
      });

      setMembers(response.data);
    } catch (error) {
      setError(error.response?.data?.message || "Could not load members");
    }
  };

  useEffect(() => {
    if (token) {
      fetchIssue();

      if (user.role === "admin") {
        fetchMembers();
      }
    }
  }, [id, token]);

  const handleStatusChange = async (e) => {
    const status = e.target.value;
    setError("");

    try {
      const response = await axios.patch(
        `${API_URL}/issues/${id}/status`,
        { status },
        { headers }
      );

      setIssue(response.data);
    } catch (error) {
      setError(error.response?.data?.message || "Could not update status");
    }
  };

  const handleAssign = async (e) => {
    const assignedTo = e.target.value;

    if (!assignedTo) return;

    setError("");

    try {
      const response = await axios.patch(
        `${API_URL}/issues/${id}/assign`,
        { assignedTo },
        { headers }
      );

      setIssue(response.data);
    } catch (error) {
      setError(error.response?.data?.message || "Could not assign issue");
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await axios.post(
        `${API_URL}/issues/${id}/comments`,
        { text: comment },
        { headers }
      );

      setIssue(response.data);
      setComment("");
    } catch (error) {
      setError(error.response?.data?.message || "Could not add comment");
    }
  };

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (!issue) {
    return (
      <div className="details">
        <Link to="/dashboard">Back to dashboard</Link>
        <p>{error || "Loading issue..."}</p>
      </div>
    );
  }

  // The backend also checks this permission.
  const canUpdateStatus =
    user.role === "admin" || issue.assignedTo?._id === user.id;

  return (
    <div className="details">
      <Link to="/dashboard">Back to dashboard</Link>

      <h2>{issue.title}</h2>

      <p><strong>Description:</strong> {issue.description}</p>
      <p><strong>Priority:</strong> {issue.priority}</p>
      <p><strong>Status:</strong> {issue.status}</p>
      <p><strong>Created by:</strong> {issue.createdBy?.name}</p>
      <p><strong>Assigned to:</strong> {issue.assignedTo?.name || "Unassigned"}</p>
      <p>
        <strong>Created at:</strong>{" "}
        {new Date(issue.createdAt).toLocaleString()}
      </p>

      {error && <p className="error">{error}</p>}

      {canUpdateStatus && (
        <div className="detail-section">
          <label htmlFor="status">Update status: </label>

          <select
            id="status"
            value={issue.status}
            onChange={handleStatusChange}
          >
            <option>Open</option>
            <option>In Progress</option>
            <option>Resolved</option>
          </select>

          {issue.status === "Resolved" && (
            <p>Reopen the issue before moving it to In Progress.</p>
          )}
        </div>
      )}

      {user.role === "admin" && (
        <div className="detail-section">
          <label htmlFor="assignedTo">Assign to: </label>

          <select
            id="assignedTo"
            value={issue.assignedTo?._id || ""}
            onChange={handleAssign}
          >
            <option value="">Select a member</option>

            {members.map((member) => (
              <option key={member._id} value={member._id}>
                {member.name} ({member.email})
              </option>
            ))}
          </select>
        </div>
      )}

      <hr />

      <h3>Comments</h3>

      {issue.comments.length === 0 && <p>No comments yet.</p>}

      {issue.comments.map((item) => (
        <div className="comment" key={item._id}>
          <strong>{item.author?.name}</strong>{" "}
          <small>{new Date(item.createdAt).toLocaleString()}</small>
          <p>{item.text}</p>
        </div>
      ))}

      <form className="comment-form" onSubmit={handleComment}>
        <label htmlFor="comment">Add a comment</label>

        <textarea
          id="comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          required
        />

        <button type="submit">Add Comment</button>
      </form>

      <hr />

      <h3>Activity History</h3>

      {issue.activityHistory.length === 0 && <p>No activity yet.</p>}

      {issue.activityHistory.map((activity) => (
        <div className="activity" key={activity._id}>
          <strong>{activity.performedBy?.name}</strong> — {activity.action}
          <br />
          <small>{new Date(activity.createdAt).toLocaleString()}</small>
        </div>
      ))}
    </div>
  );
}

export default IssueDetails;