const express = require("express");
const fs = require("fs");
const path = require("path");

const router = express.Router();

// Local Practical Folder
const PRACTICAL_FOLDER = path.join(
    __dirname,
    "..",
    "demo-files",
    "Practicals"
);

console.log("Practical folder path:", PRACTICAL_FOLDER);
console.log(
    "Practical folder exists:",
    fs.existsSync(PRACTICAL_FOLDER)
);


// ========================================
// LIST PRACTICAL FILES
// GET /api/practical
// ========================================

router.get("/", (req, res) => {
    try {
        const files = [];

        function readFiles(folder, relativeFolder = "") {
            const items = fs.readdirSync(folder);

            items.forEach((item) => {
                const fullPath = path.join(folder, item);
                const relativePath = path.join(relativeFolder, item);
                const stat = fs.statSync(fullPath);

                if (stat.isDirectory()) {
                    readFiles(fullPath, relativePath);
                } else {
                    const key =
                        "practicals/" +
                        relativePath.replace(/\\/g, "/");

                    files.push({
                        name: item,
                        key: key,
                        s3_key: key,
                        size: stat.size,
                        size_bytes: stat.size,
                        lastModified: stat.mtime,
                        type: path.extname(item).toLowerCase()
                    });
                }
            });
        }

        if (fs.existsSync(PRACTICAL_FOLDER)) {
            readFiles(PRACTICAL_FOLDER);
        }

        res.json({
            success: true,
            mode: "demo",
            files: files
        });

    } catch (error) {
        console.error("Practical loading error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load practicals."
        });
    }
});


// ========================================
// GENERATE PRACTICAL VIEW URL
// GET /api/practical/url?key=...
// ========================================

router.get("/url", (req, res) => {
    const key = String(req.query.key || "");

    if (!key.startsWith("practicals/")) {
        return res.status(400).json({
            success: false,
            message: "Invalid practical file key."
        });
    }

    const baseUrl =
        process.env.RENDER_EXTERNAL_URL ||
        `${req.protocol}://${req.get("host")}`;

    res.json({
        success: true,
        url: `${baseUrl}/api/practical/file?key=${encodeURIComponent(key)}`
    });
});


// ========================================
// GENERATE PRACTICAL DOWNLOAD URL
// GET /api/practical/download?key=...
// ========================================

router.get("/download", (req, res) => {
    const key = String(req.query.key || "");

    if (!key.startsWith("practicals/")) {
        return res.status(400).json({
            success: false,
            message: "Invalid practical file key."
        });
    }

    const baseUrl =
        process.env.RENDER_EXTERNAL_URL ||
        `${req.protocol}://${req.get("host")}`;

    res.json({
        success: true,
        url: `${baseUrl}/api/practical/file?key=${encodeURIComponent(key)}&mode=download`
    });
});


// ========================================
// OPEN OR DOWNLOAD PRACTICAL PDF
// GET /api/practical/file?key=...
// ========================================

router.get("/file", (req, res) => {
    try {
        const key = String(req.query.key || "");

        if (!key.startsWith("practicals/")) {
            return res.status(400).send("Invalid practical file key.");
        }

        const relativePath = key.slice("practicals/".length);

        const basePath = path.resolve(PRACTICAL_FOLDER);
        const filePath = path.resolve(basePath, relativePath);

        if (!filePath.startsWith(basePath + path.sep)) {
            return res.status(403).send("Access denied.");
        }

        if (
            !fs.existsSync(filePath) ||
            !fs.statSync(filePath).isFile()
        ) {
            return res.status(404).send("Practical file not found.");
        }

        if (req.query.mode === "download") {
            return res.download(filePath);
        }

        res.sendFile(filePath);

    } catch (error) {
        console.error("Practical file error:", error);

        res.status(500).send(
            "Unable to open practical file."
        );
    }
});


module.exports = router;