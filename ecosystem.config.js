module.exports = {
  apps: [
    {
      name: 'second-brain',
      cwd: '/Users/indibc/.openclaw/workspace/second-brain',
      script: './node_modules/next/dist/bin/next',
      args: 'start',
      env: {
        PORT: 3001,
        NODE_ENV: 'production',
      },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      merge_logs: true,
    },
    {
      name: 'brain-indexer',
      cwd: '/Users/indibc/.openclaw/workspace/second-brain',
      script: 'python3',
      args: 'scripts/indexer.py watch',
      instances: 1,
      autorestart: true,
      watch: false,
      cron_restart: '0 */6 * * *',  // Reindex every 6 hours
    }
  ]
};
