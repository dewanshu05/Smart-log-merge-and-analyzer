/**
 * ============================================================
 *   Smart Log Merger - Node.js Middleware Server
 * ============================================================
 */

const express    = require('express');
const multer     = require('multer');
const cors       = require('cors');
const { spawn }  = require('child_process');
const path       = require('path');
const fs         = require('fs');
const os         = require('os');

const app  = express();
const PORT = 3000;
const cppBinaryName = process.platform === 'win32' ? 'log_processor.exe' : 'log_processor';

// ── MIDDLEWARE SETUP ─────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Multer storage setup
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, os.tmpdir());
    },
    filename: (req, file, cb) => {
        const unique = Date.now() + '_' + file.originalname;
        cb(null, unique);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (ext === '.log' || ext === '.txt') cb(null, true);
        else cb(new Error('Only .log and .txt files are allowed'));
    }
});

const uploadLogs = upload.array('logFiles', 10);

// ── ROUTES ───────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.post('/process-logs', (req, res) => {
    uploadLogs(req, res, (uploadErr) => {
        if (uploadErr) {
            return res.status(400).json({ error: uploadErr.message || 'Upload failed' });
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'No log files uploaded' });
        }

        const filePaths = req.files.map(f => f.path);
        const cppBinary = path.join(__dirname, '../backend', cppBinaryName);

        if (!fs.existsSync(cppBinary)) {
            cleanup(filePaths);
            return res.status(500).json({
                error: 'C++ backend not compiled. Run: g++ -std=c++17 -O2 -o backend/log_processor backend/log_processor.cpp'
            });
        }

        const cpp = spawn(cppBinary, filePaths);
        let stdoutData = '';
        let stderrData = '';

        cpp.stdout.on('data', chunk => { stdoutData += chunk.toString(); });
        cpp.stderr.on('data', chunk => { stderrData += chunk.toString(); });

        cpp.on('close', exitCode => {
            cleanup(filePaths);

            if (exitCode !== 0) {
                return res.status(500).json({ error: 'C++ processing failed', details: stderrData });
            }

            try {
                const result = JSON.parse(stdoutData);

                // Always include these fields
                result.filesProcessed = req.files.length;
                result.fileNames = req.files.map(f => f.originalname);

                // Guarantee totalLogs exists
                if (typeof result.totalLogs === 'undefined') {
                    result.totalLogs = Array.isArray(result.mergedLogs) ? result.mergedLogs.length : 0;
                }

                res.json(result);
            } catch (parseErr) {
                res.status(500).json({
                    error: 'Invalid JSON from C++ backend',
                    raw: stdoutData.substring(0, 500),
                    parseError: parseErr.message
                });
            }
        });

        cpp.on('error', err => {
            cleanup(filePaths);
            res.status(500).json({ error: 'Failed to start C++ process: ' + err.message });
        });
    });
});

app.post('/process-demo', (req, res) => {
    const logsDir   = path.join(__dirname, '../logs');
    const cppBinary = path.join(__dirname, '../backend', cppBinaryName);

    const demoFiles = ['server1.log', 'server2.log', 'server3.log']
        .map(f => path.join(logsDir, f))
        .filter(f => fs.existsSync(f));

    if (demoFiles.length === 0) {
        return res.status(404).json({ error: 'Demo log files not found in /logs directory' });
    }

    const cpp = spawn(cppBinary, demoFiles);
    let stdoutData = '';

    cpp.stdout.on('data', chunk => { stdoutData += chunk.toString(); });
    cpp.on('close', () => {
        try {
            const result = JSON.parse(stdoutData);
            result.filesProcessed = demoFiles.length;
            result.fileNames = demoFiles.map(f => path.basename(f));

            if (typeof result.totalLogs === 'undefined') {
                result.totalLogs = Array.isArray(result.mergedLogs) ? result.mergedLogs.length : 0;
            }

            res.json(result);
        } catch (e) {
            res.status(500).json({ error: 'Parse error', raw: stdoutData });
        }
    });
});

// ── HEALTH CHECK ─────────────────────────────────────────────
app.get('/health', (req, res) => {
    const cppExists = fs.existsSync(path.join(__dirname, '../backend', cppBinaryName));
    res.json({ status: 'ok', cppBackend: cppExists ? 'ready' : 'not compiled' });
});

// ── UTILITY ──────────────────────────────────────────────────
function cleanup(files) {
    files.forEach(f => { try { fs.unlinkSync(f); } catch (_) {} });
}

// ── ERROR HANDLER ─────────────────────────────────────────────
app.use((err, req, res, next) => {
    res.status(400).json({ error: err.message });
});

// ── START SERVER ─────────────────────────────────────────────
const server = app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════╗
║  Smart Log Merger Server Running             ║
║  URL: http://localhost:${PORT}                  ║
║  Frontend: Open your browser at above URL   ║
╚══════════════════════════════════════════════╝
    `);
});

server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
        console.log(`Port ${PORT} is already in use. Existing server is likely running at http://localhost:${PORT}.`);
        process.exit(0);
    }
    throw err;
});

process.on('uncaughtException', (err) => {
    if (err && typeof err.message === 'string' && err.message.includes('Unexpected end of form')) {
        console.warn('Upload stream ended early. Request was discarded.');
        return;
    }
    throw err;
});
