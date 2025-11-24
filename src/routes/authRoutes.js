//authRoutes.js

const express = require('express');
const authController = require('../controllers/authController');
const path = require('path');
const { check, validationResult } = require('express-validator');
const authenticateToken = require('../middlewares/authMiddleware');
const logger = require('../utils/logger');
const router = express.Router();

// Serve the login page
router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', '..', 'views', 'login.html'));
});

// Route to handle signup with validation
router.post('/signup', [
    check('username').isAlphanumeric().trim().escape().isLength({ min: 3, max: 25 }),
    check('email').isEmail().normalizeEmail(),
    check('password').isLength({ min: 8 }).trim().escape(),
    check('gender').isIn(['male', 'female', 'other']),
    check('cid').isLength({ min: 11, max: 11 }).trim().escape(), // Ensure that the CID validation is accurate as per your requirements.
    check('age').isInt({ min: 18, max: 99 })
], (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        logger.warn(`Signup validation failed: ${JSON.stringify(errors.array())}`);
        return res.status(400).json({ errors: errors.array() });
    }
    authController.signup(req, res);
});

// Route to handle login with validation
router.post('/login', [
    check('username').isAlphanumeric().trim().escape(),
    check('password').isLength({ min: 8 }).trim().escape()
], (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        logger.warn(`Login validation failed: ${JSON.stringify(errors.array())}`);
        return res.status(400).json({ errors: errors.array() });
    }
    authController.login(req, res);
});

// Secure route example
router.get('/home', authenticateToken, authController.home);

module.exports = router;
