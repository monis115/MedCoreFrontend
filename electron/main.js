const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const { spawn, execSync } = require('child_process');
const http = require('http');
const fs = require('fs');

// --- Configuration ---
const BACKEND_PORT = 8081;
const BACKEND_URL = `http://localhost:${BACKEND_PORT}`;
const HEALTH_CHECK_URL = `${BACKEND_URL}/api/hospital/info`;
const HEALTH_CHECK_INTERVAL = 800;   // ms between retries
const HEALTH_CHECK_MAX_RETRIES = 75; // ~60 seconds max wait
const MAX_STARTUP_ATTEMPTS = 3;      // auto-retry up to 3 times

let mainWindow = null;
let splashWindow = null;
let backendProcess = null;
let isQuitting = false;

// --- Determine resource paths ---
function getResourcePath() {
    if (app.isPackaged) {
        return path.join(process.resourcesPath, 'backend');
    }
    return path.join(__dirname, 'backend');
}

function getBackendJarPath() {
    return path.join(getResourcePath(), 'backend.jar');
}

function getFrontendPath() {
    if (app.isPackaged) {
        return path.join(process.resourcesPath, 'frontend');
    }
    return path.join(__dirname, '..', 'dist', 'MedCoreFrontend', 'browser');
}

// --- Find Java ---
function findJava() {
    const resPath = getResourcePath();
    const baseResources = app.isPackaged ? path.join(resPath, '..') : path.join(resPath, '..');

    // 1. Check for bundled Windows JRE
    if (process.platform === 'win32') {
        const bundledWin = path.join(baseResources, 'jre-win', 'bin', 'java.exe');
        console.log(`[MedCore] Checking Windows JRE: ${bundledWin}`);
        if (fs.existsSync(bundledWin)) return bundledWin;
    }

    // 2. Check for bundled macOS JRE
    if (process.platform === 'darwin') {
        const bundledMac = path.join(baseResources, 'jre-mac', 'bin', 'java');
        console.log(`[MedCore] Checking macOS JRE: ${bundledMac}`);
        if (fs.existsSync(bundledMac)) return bundledMac;
    }

    // 3. Fallback to JAVA_HOME
    const javaHome = process.env.JAVA_HOME;
    if (javaHome) {
        const javaBin = path.join(javaHome, 'bin', process.platform === 'win32' ? 'java.exe' : 'java');
        if (fs.existsSync(javaBin)) return javaBin;
    }

    // 4. Ultimate fallback to PATH
    return process.platform === 'win32' ? 'java.exe' : 'java';
}

// --- Get DB path (space-safe) ---
function getDbConfig() {
    let dbDir;
    if (process.platform === 'win32') {
        dbDir = 'C:/MedCoreData';
    } else {
        dbDir = path.join(app.getPath('home'), '.medcore').replace(/\\/g, '/');
    }
    return {
        dbDir,
        dbPath: `${dbDir}/medcore_db`,
        lockFile: `${dbDir}/medcore_db.lock.db`,
        traceFile: `${dbDir}/medcore_db.trace.db`,
        logFile: path.join(app.getPath('home'), 'medcore_backend.log')
    };
}

// --- Create Splash/Loading Window ---
function createSplashWindow() {
    splashWindow = new BrowserWindow({
        width: 420,
        height: 300,
        frame: false,
        transparent: false,
        alwaysOnTop: true,
        resizable: false,
        backgroundColor: '#0f172a',
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    const splashHTML = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
                background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
                color: #e2e8f0;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                height: 100vh;
                overflow: hidden;
                -webkit-app-region: drag;
            }
            .logo {
                font-size: 42px;
                font-weight: 800;
                background: linear-gradient(135deg, #38bdf8, #818cf8);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                margin-bottom: 8px;
            }
            .subtitle {
                font-size: 13px;
                color: #94a3b8;
                margin-bottom: 40px;
                letter-spacing: 2px;
                text-transform: uppercase;
            }
            .loader-container {
                width: 200px;
                height: 4px;
                background: rgba(255,255,255,0.1);
                border-radius: 4px;
                overflow: hidden;
                margin-bottom: 20px;
            }
            .loader-bar {
                height: 100%;
                width: 40%;
                background: linear-gradient(90deg, #38bdf8, #818cf8);
                border-radius: 4px;
                animation: loading 1.5s ease-in-out infinite;
            }
            @keyframes loading {
                0% { transform: translateX(-100%); }
                100% { transform: translateX(350%); }
            }
            .status {
                font-size: 13px;
                color: #64748b;
                animation: pulse 2s ease-in-out infinite;
            }
            @keyframes pulse {
                0%, 100% { opacity: 0.6; }
                50% { opacity: 1; }
            }
        </style>
    </head>
    <body>
        <div class="logo">MedCore</div>
        <div class="subtitle">Hospital Management System</div>
        <div class="loader-container">
            <div class="loader-bar"></div>
        </div>
        <div class="status">Starting backend services...</div>
    </body>
    </html>`;

    splashWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(splashHTML)}`);

    splashWindow.on('closed', () => {
        splashWindow = null;
    });
}

function closeSplashWindow() {
    if (splashWindow && !splashWindow.isDestroyed()) {
        splashWindow.close();
        splashWindow = null;
    }
}

// --- Pre-launch Cleanup ---
function killLeftoverJavaProcesses() {
    return new Promise((resolve) => {
        if (process.platform === 'win32') {
            try {
                // Kill any orphaned java.exe processes from previous MedCore sessions
                spawn('taskkill', ['/im', 'java.exe', '/f'], { windowsHide: true });
                console.log('[MedCore] Killed leftover Java processes');
            } catch (e) {
                // No java.exe running — that's fine
            }
        }
        // Give OS a moment to release ports after killing processes
        setTimeout(resolve, 1500);
    });
}

function deleteStaleH2LockFiles() {
    const { lockFile, traceFile } = getDbConfig();
    const lockFilePath = lockFile.replace(/\//g, path.sep);
    const traceFilePath = traceFile.replace(/\//g, path.sep);

    try {
        if (fs.existsSync(lockFilePath)) {
            fs.unlinkSync(lockFilePath);
            console.log(`[MedCore] Deleted stale lock file: ${lockFilePath}`);
        }
        if (fs.existsSync(traceFilePath)) {
            fs.unlinkSync(traceFilePath);
            console.log(`[MedCore] Deleted stale trace file: ${traceFilePath}`);
        }
    } catch (e) {
        console.error(`[MedCore] Failed to delete lock files: ${e.message}`);
    }
}

function ensureDbDirectoryExists() {
    const { dbDir } = getDbConfig();
    const dirPath = dbDir.replace(/\//g, path.sep);
    try {
        if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true });
            console.log(`[MedCore] Created DB directory: ${dirPath}`);
        }
    } catch (e) {
        console.error(`[MedCore] Failed to create DB directory: ${e.message}`);
    }
}

// --- Verify Java Works ---
function verifyJava(javaCmd) {
    return new Promise((resolve, reject) => {
        const javaCheck = spawn(javaCmd, ['-version'], {
            stdio: ['ignore', 'pipe', 'pipe'],
            windowsHide: true
        });
        let output = '';
        javaCheck.stdout.on('data', (d) => { output += d.toString(); });
        javaCheck.stderr.on('data', (d) => { output += d.toString(); });
        javaCheck.on('error', (err) => reject(new Error(`Java not found: ${err.message}`)));
        javaCheck.on('exit', (code) => {
            console.log(`[MedCore] Java version: ${output.trim()}`);
            if (code === 0) resolve(output.trim());
            else reject(new Error(`Java check failed (code ${code}): ${output}`));
        });
    });
}

// --- Check if backend is already alive ---
function checkBackendAlive() {
    return new Promise((resolve) => {
        const req = http.get(HEALTH_CHECK_URL, { timeout: 1000 }, () => resolve(true));
        req.on('error', () => resolve(false));
        req.on('timeout', () => { req.destroy(); resolve(false); });
    });
}

// --- Start Backend (single attempt) ---
function startBackendOnce(javaCmd, jarPath) {
    const { dbPath, logFile: logFilePath } = getDbConfig();
    const jdbcUrl = `jdbc:h2:file:${dbPath};DB_CLOSE_ON_EXIT=FALSE`;

    console.log(`[MedCore] Launching: ${javaCmd} -jar ${jarPath}`);
    console.log(`[MedCore] JDBC URL: ${jdbcUrl}`);

    return new Promise((resolve, reject) => {
        let allOutput = '';
        let backendExited = false;

        backendProcess = spawn(javaCmd, [
            '-jar', jarPath,
            `--spring.datasource.url=${jdbcUrl}`,
            '--spring.datasource.username=sa',
            '--spring.datasource.password=password',
            '--spring.jpa.hibernate.ddl-auto=update',
            '--server.port=8081'
        ], {
            cwd: path.dirname(jarPath),
            stdio: ['ignore', 'pipe', 'pipe'],
            detached: process.platform !== 'win32',
            windowsHide: true
        });

        backendProcess.stdout.on('data', (data) => {
            const text = data.toString();
            console.log(`[Backend] ${text.trim()}`);
            allOutput += text;
            if (allOutput.length > 6000) allOutput = allOutput.slice(-6000);
        });

        backendProcess.stderr.on('data', (data) => {
            const text = data.toString();
            console.error(`[Backend ERR] ${text.trim()}`);
            allOutput += '[ERR] ' + text;
            if (allOutput.length > 6000) allOutput = allOutput.slice(-6000);
        });

        backendProcess.on('error', (err) => {
            console.error('[MedCore] Failed to start backend:', err.message);
            reject(new Error(`Failed to start Java: ${err.message}`));
        });

        backendProcess.on('exit', (code) => {
            console.log(`[MedCore] Backend exited with code ${code}`);
            backendExited = true;
            backendProcess = null;

            // Write a log file for diagnosis
            try {
                const logContent = `MedCore Backend Log\n` +
                    `Date: ${new Date().toISOString()}\n` +
                    `Exit Code: ${code}\n` +
                    `Java: ${javaCmd}\n` +
                    `JAR: ${jarPath}\n` +
                    `JDBC: ${jdbcUrl}\n` +
                    `---OUTPUT---\n${allOutput}\n`;
                fs.writeFileSync(logFilePath, logContent);
            } catch (e) { /* ignore */ }

            if (!isQuitting) {
                reject(new Error(`Backend exited with code ${code}.\n\n${allOutput.trim().slice(-600)}`));
            }
        });

        // Poll for backend readiness
        let retries = 0;
        const check = () => {
            if (backendExited) return;

            retries++;
            if (retries > HEALTH_CHECK_MAX_RETRIES) {
                // Kill the hanging process
                try {
                    if (backendProcess) backendProcess.kill('SIGKILL');
                } catch (e) { /* ignore */ }
                reject(new Error('Backend failed to start within 60 seconds.'));
                return;
            }

            const req = http.get(HEALTH_CHECK_URL, { timeout: 2000 }, () => {
                console.log(`[MedCore] Backend ready after ${retries} checks (~${Math.round(retries * HEALTH_CHECK_INTERVAL / 1000)}s)`);
                resolve();
            });

            req.on('error', () => setTimeout(check, HEALTH_CHECK_INTERVAL));
            req.on('timeout', () => { req.destroy(); setTimeout(check, HEALTH_CHECK_INTERVAL); });
        };

        setTimeout(check, 2000);
    });
}

// --- Start Backend with Auto-Retry ---
async function startBackend() {
    // Check if already running
    const isAlive = await checkBackendAlive();
    if (isAlive) {
        console.log('[MedCore] Backend is already running. Reusing it.');
        return;
    }

    const jarPath = getBackendJarPath();
    if (!fs.existsSync(jarPath)) {
        throw new Error(`Backend JAR not found at: ${jarPath}`);
    }

    const javaCmd = findJava();

    // Verify Java works
    await verifyJava(javaCmd);

    let lastError = null;

    for (let attempt = 1; attempt <= MAX_STARTUP_ATTEMPTS; attempt++) {
        console.log(`[MedCore] === Startup attempt ${attempt}/${MAX_STARTUP_ATTEMPTS} ===`);

        // Clean up before each attempt
        deleteStaleH2LockFiles();
        ensureDbDirectoryExists();

        try {
            await startBackendOnce(javaCmd, jarPath);
            console.log('[MedCore] Backend started successfully!');
            return; // Success!
        } catch (err) {
            lastError = err;
            console.error(`[MedCore] Attempt ${attempt} failed: ${err.message}`);

            if (attempt < MAX_STARTUP_ATTEMPTS) {
                console.log('[MedCore] Cleaning up and retrying in 3 seconds...');

                // Kill any leftover process
                if (process.platform === 'win32') {
                    try {
                        spawn('taskkill', ['/im', 'java.exe', '/f'], { windowsHide: true });
                    } catch (e) { /* ignore */ }
                }

                // Wait before retrying
                await new Promise(r => setTimeout(r, 3000));
            }
        }
    }

    // All attempts failed
    throw lastError || new Error('Backend failed to start after all retry attempts.');
}

// --- Kill Backend (Graceful + Force) ---
function killBackend() {
    if (!backendProcess) return;

    console.log('[MedCore] Shutting down backend...');
    isQuitting = true;

    // 1. Try graceful HTTP shutdown first (Spring Boot Actuator)
    const shutdownReq = http.request({
        hostname: 'localhost',
        port: BACKEND_PORT,
        path: '/actuator/shutdown',
        method: 'POST',
        timeout: 2000
    });
    shutdownReq.on('error', () => { /* ignore — will force kill below */ });
    shutdownReq.end();

    // 2. Force kill after 2 seconds if still running
    setTimeout(() => {
        try {
            if (process.platform === 'win32') {
                if (backendProcess && backendProcess.pid) {
                    spawn('taskkill', ['/pid', backendProcess.pid.toString(), '/f', '/t'], { windowsHide: true });
                }
                // Fallback: kill all java.exe
                setTimeout(() => {
                    spawn('taskkill', ['/im', 'java.exe', '/f'], { windowsHide: true });
                }, 500);
            } else {
                if (backendProcess && backendProcess.pid) {
                    process.kill(-backendProcess.pid, 'SIGTERM');
                    setTimeout(() => {
                        try {
                            if (backendProcess && !backendProcess.killed) {
                                backendProcess.kill('SIGKILL');
                            }
                        } catch (e) { /* ignore */ }
                    }, 2000);
                }
            }
        } catch (e) {
            console.error('[MedCore] Error killing backend:', e.message);
        }
    }, 2000);

    backendProcess = null;
}

// --- Create Main Window ---
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 820,
        minWidth: 960,
        minHeight: 600,
        title: 'MedCore — Hospital Management System',
        icon: path.join(__dirname, 'icons', 'icon.png'),
        backgroundColor: '#0f172a',
        show: false,
        autoHideMenuBar: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    });

    mainWindow.setMenuBarVisibility(false);

    const frontendPath = getFrontendPath();
    const indexPath = path.join(frontendPath, 'index.html');

    console.log(`[MedCore] Loading frontend from: ${indexPath}`);
    mainWindow.loadFile(indexPath);

    mainWindow.once('ready-to-show', () => {
        // Close splash and show main window
        closeSplashWindow();
        mainWindow.show();
        mainWindow.focus();
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// --- App Lifecycle ---
app.whenReady().then(async () => {
    // Show loading splash immediately
    createSplashWindow();

    try {
        // Step 1: Kill any zombie Java processes from previous sessions
        await killLeftoverJavaProcesses();

        // Step 2: Start the backend (with auto-retry)
        await startBackend();

        // Step 3: Create the main window
        createWindow();
    } catch (err) {
        console.error('[MedCore] Startup failed:', err.message);
        closeSplashWindow();

        const { logFile } = getDbConfig();
        dialog.showErrorBox('MedCore Startup Error',
            `Failed to start the application.\n\n${err.message}\n\nLog file: ${logFile}`);
        app.quit();
    }
});

app.on('window-all-closed', () => {
    killBackend();
    app.quit();
});

app.on('before-quit', () => {
    isQuitting = true;
    killBackend();
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0 && backendProcess) {
        createWindow();
    }
});
