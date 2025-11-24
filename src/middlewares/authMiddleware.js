//authMiddleware.js

const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

// Middleware to verify the JWT token
const authenticateToken = (req, res, next) => {
    // Retrieve the 'Authorization' header
    const authHeader = req.headers['Authorization'];
    // Extract the token from the header
    const token = authHeader && authHeader.split(' ')[1];

    logger.info('Authentication attempt', { authHeader }); // Log authorization header
    console.log('Authorization Header:', authHeader);  // Log the authorization header

    if (!token) {
        logger.warn('Access denied: No token provided');
        return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    try {
        // Verify the token
        const verified = jwt.verify(token, process.env.JWT_SECRET);
        req.user = verified; // Attach verified user info to the request object
        logger.info('Token verification successful');
        next(); // Continue to the next middleware or route handler
    } catch (err) {
        logger.warn('Invalid or expired token');
        res.status(403).json({ message: 'Invalid or expired token.' });
    }
};

module.exports = authenticateToken;
