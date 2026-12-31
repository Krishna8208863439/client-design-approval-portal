require('dotenv').config();
const { createServer } = require('./server');

const PORT = process.env.PORT || 3001;

const { httpServer } = createServer();

httpServer.listen(PORT, () => {
  console.log(`[realtime] Socket.IO relay listening on port ${PORT}`);
});
