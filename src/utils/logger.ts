import { appendFileSync } from 'fs';
import { join } from 'path';

const LOG_DIR = join(process.cwd(), 'logs');
const LOG_FILE = join(LOG_DIR, 'app.log');

// Create logs directory if it doesn't exist
try {
  const fs = await import('fs');
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
} catch (error) {
  // Directory might already exist
}

export const logger = {
  info: (message: string, data?: any) => {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [INFO] ${message}${data ? '\n' + JSON.stringify(data, null, 2) : ''}\n`;
    
    console.log(logMessage);
    try {
      appendFileSync(LOG_FILE, logMessage);
    } catch (error) {
      // Fail silently if can't write to file
    }
  },
  
  error: (message: string, error?: any) => {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [ERROR] ${message}${error ? '\n' + JSON.stringify(error, null, 2) : ''}\n`;
    
    console.error(logMessage);
    try {
      appendFileSync(LOG_FILE, logMessage);
    } catch (err) {
      // Fail silently if can't write to file
    }
  },
  
  debug: (message: string, data?: any) => {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [DEBUG] ${message}${data ? '\n' + JSON.stringify(data, null, 2) : ''}\n`;
    
    console.log(logMessage);
    try {
      appendFileSync(LOG_FILE, logMessage);
    } catch (error) {
      // Fail silently if can't write to file
    }
  },
  
  warn: (message: string, data?: any) => {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [WARN] ${message}${data ? '\n' + JSON.stringify(data, null, 2) : ''}\n`;
    
    console.warn(logMessage);
    try {
      appendFileSync(LOG_FILE, logMessage);
    } catch (error) {
      // Fail silently if can't write to file
    }
  }
};
