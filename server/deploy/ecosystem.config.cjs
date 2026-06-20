module.exports = {
  apps: [
    { name: 'birdora-api', script: 'src/server.js', cwd: '/opt/birdora-server', env: { NODE_ENV: 'production' } },
    { name: 'birdora-recognition-worker', script: 'src/modules/recognition/recognition.worker.js', cwd: '/opt/birdora-server', env: { NODE_ENV: 'production' } }
  ]
}
