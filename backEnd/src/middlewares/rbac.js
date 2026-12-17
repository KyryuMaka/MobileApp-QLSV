import { RolePermission } from "../models/index.js";

export const hasRolePermission = async (role, permissionKey) => {
  if (!role) return false;
  if (role === "super_admin") return true;
  const rule = await RolePermission.findOne({
    where: { role, permissionKey },
  });
  return Boolean(rule?.allowed);
};

export const requirePermission = (permissionKey) => async (req, res, next) => {
  try {
    const allowed = await hasRolePermission(req.user?.role, permissionKey);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: `Vai trò "${req.user?.role}" không có quyền thực hiện thao tác này (${permissionKey}).`,
      });
    }
    next();
  } catch (err) {
    next(err);
  }
};
