const mongoose = require("mongoose");
const Issue = require("../models/Issue");
const User = require("../models/User");

const statuses = ["Open", "In Progress", "Resolved"];
const priorities = ["Low", "Medium", "High"];

// Admin can view all issues.
// A member can view issues they created or are assigned.
const accessFilter = (user) => {
  if (user.role === "admin") {
    return {};
  }

  return {
    $or: [
      { createdBy: user._id },
      { assignedTo: user._id },
    ],
  };
};

// Load an issue only if the logged-in user can view it.
const findAccessibleIssue = async (id, user) => {
  return Issue.findOne({
    _id: id,
    ...accessFilter(user),
  });
};

// Replace user IDs with basic user details.
const populateIssue = async (issue) => {
  return issue.populate([
    { path: "createdBy assignedTo", select: "name email" },
    { path: "comments.author", select: "name" },
    { path: "activityHistory.performedBy", select: "name" },
  ]);
};

const handleError = (res, error) => {
  if (error.name === "VersionError") {
    return res.status(409).json({
      message: "Issue was updated by someone else. Refresh and try again.",
    });
  }

  console.error(error.message);
  return res.status(500).json({ message: "Server error" });
};

// POST /api/issues
const createIssue = async (req, res) => {
  try {
    const { title, description, priority = "Medium" } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      !priorities.includes(priority)
    ) {
      return res.status(400).json({
        message: "Enter a title, description and valid priority",
      });
    }

    const issue = await Issue.create({
      title,
      description,
      priority,
      createdBy: req.user._id,
      activityHistory: [
        {
          action: "Created the issue",
          performedBy: req.user._id,
        },
      ],
    });

    res.status(201).json(await populateIssue(issue));
  } catch (error) {
    handleError(res, error);
  }
};

// GET /api/issues?status=Open&priority=High&search=login
const getIssues = async (req, res) => {
  try {
    const { status, priority, search } = req.query;

    if (
      (status !== undefined && !statuses.includes(status)) ||
      (priority !== undefined && !priorities.includes(priority)) ||
      (search !== undefined && typeof search !== "string")
    ) {
      return res.status(400).json({ message: "Invalid filters" });
    }

    const filter = accessFilter(req.user);

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    if (search) {
      // Treat special characters as normal text.
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.title = { $regex: safeSearch, $options: "i" };
    }

    const issues = await Issue.find(filter)
      .populate("createdBy assignedTo", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(issues);
  } catch (error) {
    handleError(res, error);
  }
};

// GET /api/issues/:id
const getIssueById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid issue ID" });
    }

    const issue = await findAccessibleIssue(req.params.id, req.user);

    if (!issue) {
      return res.status(404).json({
        message: "Issue not found or access denied",
      });
    }

    res.status(200).json(await populateIssue(issue));
  } catch (error) {
    handleError(res, error);
  }
};

// PATCH /api/issues/:id/status
const updateStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid issue ID" });
    }

    const issue = await findAccessibleIssue(req.params.id, req.user);

    if (!issue) {
      return res.status(404).json({
        message: "Issue not found or access denied",
      });
    }

    const isAssignee = issue.assignedTo?.toString() === req.user._id.toString();

    if (req.user.role !== "admin" && !isAssignee) {
      return res.status(403).json({
        message: "Only the assigned member or admin can update status",
      });
    }

    const { status } = req.body;

    if (!statuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    if (issue.status === "Resolved" && status === "In Progress") {
      return res.status(400).json({
        message: "Reopen the issue before moving it to In Progress",
      });
    }

    if (issue.status !== status) {
      issue.activityHistory.push({
        action: `Status changed from ${issue.status} to ${status}`,
        performedBy: req.user._id,
      });

      issue.status = status;
      await issue.save();
    }

    res.status(200).json(await populateIssue(issue));
  } catch (error) {
    handleError(res, error);
  }
};

// PATCH /api/issues/:id/assign
const assignIssue = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid issue ID" });
    }

    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    const { assignedTo } = req.body;

    if (!mongoose.isValidObjectId(assignedTo)) {
      return res.status(400).json({ message: "Invalid member ID" });
    }

    const member = await User.findById(assignedTo);

    if (!member || member.role !== "member") {
      return res.status(400).json({ message: "Member not found" });
    }

    if (issue.assignedTo?.toString() !== member._id.toString()) {
      const previous = issue.assignedTo
        ? await User.findById(issue.assignedTo)
        : null;

      issue.activityHistory.push({
        action: `Assigned from ${previous?.name || "Unassigned"} to ${member.name}`,
        performedBy: req.user._id,
      });

      issue.assignedTo = member._id;
      await issue.save();
    }

    res.status(200).json(await populateIssue(issue));
  } catch (error) {
    handleError(res, error);
  }
};

// POST /api/issues/:id/comments
const addComment = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid issue ID" });
    }

    const issue = await findAccessibleIssue(req.params.id, req.user);

    if (!issue) {
      return res.status(404).json({
        message: "Issue not found or access denied",
      });
    }

    const { text } = req.body;

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ message: "Comment cannot be empty" });
    }

    issue.comments.push({
      text: text.trim(),
      author: req.user._id,
    });

    await issue.save();

    res.status(201).json(await populateIssue(issue));
  } catch (error) {
    handleError(res, error);
  }
};

// GET /api/issues/members
const getMembers = async (req, res) => {
  try {
    const members = await User.find({ role: "member" })
      .select("name email");

    res.status(200).json(members);
  } catch (error) {
    handleError(res, error);
  }
};

module.exports = {
  createIssue,
  getIssues,
  getIssueById,
  updateStatus,
  assignIssue,
  addComment,
  getMembers,
};