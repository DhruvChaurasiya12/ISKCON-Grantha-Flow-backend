import multer from "multer";
import path from "path";
import fs from "fs";

/* ===========================
   Dynamic upload middleware
=========================== */
function createImageUploader(folderName) {
  const uploadDir = `uploads/${folderName}`;

  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueName =
        Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, uniqueName + path.extname(file.originalname));
    },
  });

  const fileFilter = (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only image files are allowed"), false);
    } else {
      cb(null, true);
    }
  };

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  });
}

/* ===========================
   EXPORT UPLOADERS
=========================== */
export const uploadBankQR = createImageUploader("bank_qr");
export const uploadBookCover = createImageUploader("book_covers");
