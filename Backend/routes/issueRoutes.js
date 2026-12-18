const express = require("express");
const router = express.Router();

const {
  createIssue,
  getIssues,
  getIssueById,
  updateStatus,
  assignIssue,
  addComment,
  getMembers,
} = require("../controllers/issueController");

const { protect, adminOnly } = require("../middleware/authMiddleware");

// Every issue route requires a valid token
router.use(protect);

router.get("/members", adminOnly, getMembers);

router.post("/", createIssue);
router.get("/", getIssues);
router.get("/:id", getIssueById);

router.patch("/:id/status", updateStatus);
router.patch("/:id/assign", adminOnly, assignIssue);

router.post("/:id/comments", addComment);

module.exports = router;