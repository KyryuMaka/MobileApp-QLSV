// Bảng mã hóa Code 39 chuẩn (Industrial Standard Barcode)
// Chẵn là vạch đen (bar), lẻ là khoảng trắng (space)
// w = wide (vạch dày), n = narrow (vạch mỏng)
export const CODE39_MAP = {
  "0": "nnnwwnwnn",
  "1": "wnnnwnnnw",
  "2": "nnwnwnnnw",
  "3": "wnwnwnnnn",
  "4": "nnnwwnnnw",
  "5": "wnnwwnnnn",
  "6": "nnwwwnnnn",
  "7": "nnnwnnwnw",
  "8": "wnnwnnwnn",
  "9": "nnwnnnwnn",
  A: "wnnnnnwnw",
  B: "nnwnnnwnw",
  C: "wnwnnnwnn",
  D: "nnnwnnwnw",
  E: "wnnwnnwnn",
  F: "nnwnwnwnn",
  G: "nnnnnwwwn",
  H: "wnnnnwwwn",
  I: "nnwnnwwwn",
  J: "nnnwnwwwn",
  K: "wnnnnnnnw",
  L: "nnwnnnnnw",
  M: "wnwnnnnnn",
  N: "nnnwnnnnw",
  O: "wnnwnnnnn",
  P: "nnwnwnnnn",
  Q: "nnnnnnwwn",
  R: "wnnnnnwwn",
  S: "nnwnnnwwn",
  T: "nnnwnnwwn",
  U: "wwnnnnnnw",
  V: "nwwnnnnnw",
  W: "wwwnnnnnn",
  X: "nwnnwnnnw",
  Y: "wwnnwnnnn",
  Z: "nwwnwnnnn",
  "-": "nwnnnnwnw",
  ".": "wwnnnnwnn",
  " ": "nwwnnnwnn",
  $: "nwnwnwnnn",
  "/": "nwnwnnnwn",
  "+": "nwnnnwnwn",
  "%": "nnnwnwnwn",
  "*": "nwnnwnwnn",
};

/**
 * Chuyển đổi một chuỗi văn bản thành mảng các vạch Barcode
 * @param {string} value Chuỗi cần mã hóa (VD: SV001)
 * @param {number} narrowWidth Độ rộng vạch mỏng
 * @param {number} wideWidth Độ rộng vạch dày
 * @param {string} barColor Màu vạch đen
 * @param {string} spaceColor Màu khoảng trắng
 */
export function encodeCode39(
  value = "",
  narrowWidth = 2,
  wideWidth = 5,
  barColor = "#0f172a",
  spaceColor = "#f8fafc"
) {
  const fullCode = `*${value.toUpperCase()}*`;
  const elements = [];

  for (let i = 0; i < fullCode.length; i++) {
    const char = fullCode[i];
    const pattern = CODE39_MAP[char] || CODE39_MAP["-"];

    for (let j = 0; j < pattern.length; j++) {
      const isBar = j % 2 === 0;
      const isWide = pattern[j] === "w";
      const width = isWide ? wideWidth : narrowWidth;

      elements.push({
        width,
        color: isBar ? barColor : spaceColor,
      });
    }

    // Khoảng cách giữa các ký tự
    elements.push({ width: narrowWidth, color: spaceColor });
  }

  return elements;
}