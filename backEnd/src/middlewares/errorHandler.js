export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const errorHandler = (err, req, res, _next) => {
  console.error(`[API Error] ${req.method} ${req.originalUrl}:`, err);

  if (err.name === "SequelizeUniqueConstraintError") {
    const field = err.errors?.[0]?.path || "dữ liệu";
    return res.status(409).json({
      success: false,
      message: `Giá trị trường "${field}" đã tồn tại trong hệ thống!`,
    });
  }

  if (err.name === "SequelizeForeignKeyConstraintError") {
    return res.status(400).json({
      success: false,
      message: "Vi phạm ràng buộc khóa ngoại — dữ liệu tham chiếu không tồn tại hoặc đang được sử dụng.",
    });
  }

  if (err.name === "SequelizeValidationError") {
    return res.status(400).json({
      success: false,
      message: err.errors?.map((e) => e.message).join("; ") || "Dữ liệu đầu vào không hợp lệ.",
    });
  }

  return res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Lỗi máy chủ nội bộ.",
  });
};
