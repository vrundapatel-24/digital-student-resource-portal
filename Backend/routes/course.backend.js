const express = require("express");
const fs = require("fs");
const path = require("path");

const router = express.Router();

const DEMO_FOLDER = path.join(
    __dirname,
    "..",
    "demo-files",
    "courses"
);

/* GET COURSES AND FILES */

router.get("/", (req, res) => {
    try {
        const courses = [];
        const files = [];

        if (!fs.existsSync(DEMO_FOLDER)) {
            return res.json({
                success: true,
                mode: "demo",
                courses: [],
                files: []
            });
        }

        const folders = fs.readdirSync(DEMO_FOLDER, {
            withFileTypes: true
        });

        folders.forEach(folder => {
            if (!folder.isDirectory()) return;

            const courseName = folder.name;
            const coursePath = path.join(
                DEMO_FOLDER,
                courseName
            );

            courses.push({
                name: courseName,
                prefix: `course/${courseName}/`
            });

            const courseFiles = fs.readdirSync(
                coursePath,
                { withFileTypes: true }
            );

            courseFiles.forEach(file => {
                if (!file.isFile()) return;

                const filePath = path.join(
                    coursePath,
                    file.name
                );

                const key = `course/${courseName}/${file.name}`;

                files.push({
                    course: courseName,
                    name: file.name,
                    key: key,
                    size: fs.statSync(filePath).size,
                    type: path.extname(file.name)
                });
            });
        });

        res.json({
            success: true,
            mode: "demo",
            courses,
            files
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to load demo courses."
        });
    }
});

/* GET FILE URL */

router.get("/file-url", (req, res) => {
    try {
        const key = req.query.key;
        const mode = req.query.mode === "download"
            ? "download"
            : "view";

        if (!key || !key.startsWith("course/")) {
            return res.status(400).json({
                success: false,
                message: "Invalid file key."
            });
        }

        const relativePath = key.substring(
            "course/".length
        );

        const filePath = path.resolve(
            DEMO_FOLDER,
            relativePath
        );

        if (!filePath.startsWith(
            path.resolve(DEMO_FOLDER) + path.sep
        )) {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "File not found."
            });
        }

        res.json({
            success: true,
            mode,
            url: `${req.protocol}://${req.get("host")}/api/demo_courses/file?key=${encodeURIComponent(key)}&mode=${mode}`,
            fileName: path.basename(filePath),
            fileType: path.extname(filePath).slice(1)
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to generate file URL."
        });
    }
});

/* VIEW OR DOWNLOAD FILE */

router.get("/file", (req, res) => {
    try {
        const key = req.query.key;
        const mode = req.query.mode === "download"
            ? "download"
            : "view";

        if (!key || !key.startsWith("course/")) {
            return res.status(400).send("Invalid file key.");
        }

        const relativePath = key.substring(
            "course/".length
        );

        const filePath = path.resolve(
            DEMO_FOLDER,
            relativePath
        );

        if (!filePath.startsWith(
            path.resolve(DEMO_FOLDER) + path.sep
        )) {
            return res.status(403).send("Access denied.");
        }

        if (!fs.existsSync(filePath)) {
            return res.status(404).send("File not found.");
        }

        if (mode === "download") {
            return res.download(filePath);
        }

        res.type(path.extname(filePath));
        res.sendFile(filePath);

    } catch (error) {
        console.error(error);
        res.status(500).send("Failed to open file.");
    }
});

module.exports = router;
