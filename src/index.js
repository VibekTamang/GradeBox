const express = require('express');
const path = require('path');
const cors = require('cors');
const csurf = require('csurf');
const cookieParser = require('cookie-parser');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/authRoutes');
// Import DB config (connects to MongoDB)
require('./config/dbConfig');

const app = express();

// Middleware
app.use(express.json());
app.use(cookieParser());

// Enable CORS for your frontend origin as needed, or remove if not needed
app.use(cors({
    origin: 'http://localhost:8000', // adjust to your client app URL
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    allowedHeaders: ['Authorization', 'Content-Type', 'authHeader'],
    credentials: true
}));

// CSRF protection middleware (using cookies)
app.use(csurf({ cookie: true }));

// Serve static files from 'public' folder
app.use(express.static(path.join(__dirname, '..', 'public')));

// Middleware to pass CSRF token to clients via a cookie or header
app.use((req, res, next) => {
    res.cookie('XSRF-TOKEN', req.csrfToken());
    next();
});

// Routes
app.use('/', authRoutes);

// Global error handler for CSRF errors
app.use((err, req, res, next) => {
    if (err.code === 'EBADCSRFTOKEN') {
        return res.status(403).json({ message: 'Invalid CSRF token' });
    }
    next(err);
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
