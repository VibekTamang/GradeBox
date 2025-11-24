const mongoose = require('mongoose');

// Define schema for login information
const logInSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        minlength: 3,
        maxlength: 25
    },
    email: {
        type: String,
        required: true,
        unique: true,
        match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
    },
    password: {
        type: String,
        required: true
    },
    gender: {
        type: String,
        required: true,
        enum: ['male', 'female', 'other']
    },
    cid: {
        type: String,
        required: true,
        unique: true,
        match: [/^\d{11}$/, 'CID must be exactly 11 digits']
    },
    age: {
        type: Number,
        required: true,
        min: 18,
        max: 99
    }
});

// Create a model based on the schema
const LogInCollection = mongoose.model('LogInCollection', logInSchema);

module.exports = LogInCollection;
