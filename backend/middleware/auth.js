const jwt = require("jsonwebtoken");
const User = require("../model/User");

const protect = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const token = header.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const dbUser = await User.findById(decoded.id).select(
      "_id name email role managerId department departmentId isActive"
    );

    if (!dbUser) {
      return res.status(401).json({ error: "User account not found" });
    }
    if (dbUser.isActive === false) {
      return res.status(403).json({ error: "Account is deactivated" });
    }

    req.user = {
      id: dbUser._id.toString(),
      _id: dbUser._id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
      managerId: dbUser.managerId ? dbUser.managerId.toString() : null,
      department: dbUser.department,
      departmentId: dbUser.departmentId ? dbUser.departmentId.toString() : null,
    };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      error: `Forbidden: requires ${allowedRoles.join(" or ")} role`,
    });
  }
  next();
};

const adminOnly = authorize("admin");
const managerOrAdmin = authorize("admin", "manager");

module.exports = { protect, authorize, adminOnly, managerOrAdmin };
