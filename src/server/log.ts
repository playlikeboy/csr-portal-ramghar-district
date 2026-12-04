/** Structured JSON logs (visible in `wrangler tail` and Workers Logs). Never log secrets or personal data. */
type Level = 'debug' | 'info' | 'warn' | 'error';

function write(level: Level, event: string, data?: Record<string, unknown>) {
  const line = JSON.stringify({level, event, time: new Date().toISOString(), ...data});
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const log = {
  debug: (event: string, data?: Record<string, unknown>) => {
    if (process.env.NODE_ENV !== 'production') write('debug', event, data);
  },
  info: (event: string, data?: Record<string, unknown>) => write('info', event, data),
  warn: (event: string, data?: Record<string, unknown>) => write('warn', event, data),
  error: (event: string, data?: Record<string, unknown>) => write('error', event, data),
};
