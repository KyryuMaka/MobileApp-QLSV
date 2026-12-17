// Table: email_domains (Danh mục Domain email của phần mềm - quản lý bởi IT / Super Admin)
// PK: id | Unique: domain
export const EMAIL_DOMAINS_TABLE = [
  {
    id: "dom1",
    domain: "university.edu.vn",
    label: "Tên miền chính Trường Đại học",
    isDefault: true,
  },
  {
    id: "dom2",
    domain: "cntt.edu.vn",
    label: "Tên miền riêng Khoa Công nghệ Thông tin",
    isDefault: false,
  },
  {
    id: "dom3",
    domain: "fit.edu.vn",
    label: "Tên miền dự phòng (FIT Portal)",
    isDefault: false,
  },
];
