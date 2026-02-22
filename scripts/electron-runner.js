const { spawn } = require('child_process');
const electron = require('electron');

// CRITICAL: The IDE or terminal might inject this, causing Electron to run as a pure Node.js process.
// We must delete it before spawning the actual Electron binary.
delete process.env.ELECTRON_RUN_AS_NODE;

const args = process.argv.slice(2);
// If no arguments, default to starting '.'
if (args.length === 0) {
    args.push('.');
}

const child = spawn(electron, args, {
    stdio: 'inherit',
    env: process.env,
    windowsHide: false
});

child.on('close', (code) => {
    process.exit(code);
});
