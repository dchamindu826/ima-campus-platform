module.exports = {
  apps: [
    {
      name: 'sm48-backend',
      cwd: '/root/SM48-V2/backend',
      script: 'server.js',
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
      },
      autorestart: true,
      max_restarts: 10,
    },
    {
      name: 'sm48-frontend',
      cwd: '/root/SM48-V2/frontend',
      script: 'node_modules/.bin/vite',
      args: 'preview --port 3000 --host 127.0.0.1',
      env: {
        NODE_ENV: 'production',
      },
      autorestart: true,
      max_restarts: 10,
    },
  ],
};
