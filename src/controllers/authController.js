//authController.js

const LogInCollection = require('../models/userModel');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');  // Path module for file operations
const logger = require('../utils/logger'); 
    

// Controller to handle user registration
exports.signup = async (req, res) => {
    try {
        const { username, email, password, confirmPassword, gender, cid, age } = req.body;
        logger.info(`Signup attempt: username=${username}, email=${email}, cid=${cid}`);

        // Check for existing user
        const existingUser = await LogInCollection.findOne({
            $or: [{ name: username }, { email: email }, { cid: cid }]
        });

        if (existingUser) {
            logger.warn(`Signup failed: username/email/cid already exists - username=${username}, email=${email}, cid=${cid}`);
            return res.status(400).json({ message: 'Username, email, or CID already exists' });
        }

        // Check for password match
        if (password !== confirmPassword) {
            logger.warn(`Signup failed: Passwords do not match for username=${username}`);
            return res.status(400).json({ message: 'Passwords do not match' });
        }

        // Hash password and create new user
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new LogInCollection({ name: username, email, password: hashedPassword, gender, cid, age });
        await newUser.save();

        logger.info(`User successfully registered: username=${username}, email=${email}, cid=${cid}`);
        res.status(201).json({ message: 'User registered successfully' });
        
    } catch (error) {
        logger.error(`Signup error for username=${req.body.username}: ${error.message}`);
        res.status(500).json({ message: 'Server error' });
    }
};

// Controller to handle user login
exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;
        logger.info(`Login attempt: username=${username}`);

        const user = await LogInCollection.findOne({ name: username });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            logger.warn(`Login failed: Invalid credentials for username=${username}`);
            return res.status(401).json({ message: 'Invalid username or password.' });
        }

        // Generate token
        const token = jwt.sign({ _id: user._id}, process.env.JWT_SECRET, {
            expiresIn: '1h',
        });
        logger.info(`Login successful: username=${username}`);
        res.json({ token });

    } catch (error) {
        logger.error(`Login error for username=${req.body.username}: ${error.message}`);
        res.status(500).json({ message: 'Server error' });
    }
};

// Serve the home page
exports.home = (req, res) => {
    try {
        const filePath = path.join(__dirname, '..', '..', 'views', 'home.html');
        logger.info('Serving home page');
        res.sendFile(filePath, (err) => {
            if (err) {
                logger.error(`Error sending home page: ${err.message}`);
                res.status(500).json({ message: 'Error sending file' });
            }
        });
    } catch (error) {
        logger.error(`Home page error: ${error.message}`);
        res.status(500).json({ message: 'Server error' });
    }
};
