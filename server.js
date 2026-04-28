const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const morgan = require('morgan');


dotenv.config();

const auth = require('./routes/auth.routes');
const pickups = require('./routes/pickup.routes');

const adminRoutes = require('./routes/adminRoutes');


const app = express();
mongoose.set('bufferCommands', false);

const DEFAULT_PORT = Number(process.env.PORT) || 8000;
const MAX_PORT_ATTEMPTS = 10;

let dbState = {
  connected: false,
  uri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ewaste-platform',
  error: null,
  attemptedAt: null
};

app.use(express.json());
app.use(cors());
if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    server: 'running',
    port: Number(process.env.ACTIVE_PORT) || DEFAULT_PORT,
    database: dbState.connected ? 'connected' : 'disconnected',
    databaseError: dbState.error,
    mongoHost: safeMongoHost(dbState.uri)
  });
});

app.use('/api/auth', auth);
app.use('/api/pickups', pickups);
app.use('/api/admin', adminRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Server Error'
  });
});

function safeMongoHost(uri) {
  if (!uri) return null;

  try {
    if (uri.startsWith('mongodb+srv://')) {
      return uri.replace('mongodb+srv://', '').split('@').pop().split('/')[0];
    }

    if (uri.startsWith('mongodb://')) {
      return uri.replace('mongodb://', '').split('@').pop().split('/')[0];
    }
  } catch (error) {
    return 'unavailable';
  }

  return 'unavailable';
}

function classifyMongoError(error) {
  const message = error?.message || 'Unknown MongoDB connection error';

  if (message.includes('ENOTFOUND')) {
    return `MongoDB DNS lookup failed for ${safeMongoHost(dbState.uri)}. Check the Atlas cluster hostname or internet/DNS access.`;
  }

  if (message.includes('bad auth') || message.includes('Authentication failed')) {
    return 'MongoDB authentication failed. Check the username and password in MONGO_URI.';
  }

  if (message.includes('ECONNREFUSED')) {
    return 'MongoDB refused the connection. Start the MongoDB server or update MONGO_URI.';
  }

  if (message.includes('Server selection timed out')) {
    return 'MongoDB was not reachable before the timeout. Check network access and Atlas IP allowlisting.';
  }

  return message;
}

async function connectToDatabase() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ewaste-platform';
  dbState = {
    connected: false,
    uri: mongoUri,
    error: null,
    attemptedAt: new Date().toISOString()
  };

  console.log(`Connecting to MongoDB at ${safeMongoHost(mongoUri)}...`);

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 8000
    });

    dbState.connected = true;
    console.log('MongoDB connected successfully');
  } catch (error) {
    dbState.error = classifyMongoError(error);
    console.error('MongoDB connection error:', dbState.error);
    console.log('Server will still run locally, but database-backed features will return 503 until MongoDB is available.');
  }
}

function listenOnPort(port, attemptsLeft = MAX_PORT_ATTEMPTS) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, () => {
      process.env.ACTIVE_PORT = String(port);
      console.log(`Backend running on http://127.0.0.1:${port}`);
      resolve(server);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE' && attemptsLeft > 0) {
        console.warn(`Port ${port} is busy. Retrying on ${port + 1}...`);
        return resolve(listenOnPort(port + 1, attemptsLeft - 1));
      }

      if (error.code === 'EADDRINUSE') {
        return reject(new Error(`Could not find a free port between ${DEFAULT_PORT} and ${port}.`));
      }

      reject(error);
    });
  });
}

async function startServer() {
  await connectToDatabase();
  await listenOnPort(DEFAULT_PORT);
}

process.on('SIGINT', async () => {
  await mongoose.connection.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await mongoose.connection.close();
  process.exit(0);
});

startServer().catch((error) => {
  console.error('Startup error:', error.message);
  process.exit(1);
});
