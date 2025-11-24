const mongoose = require('mongoose');

mongoose.set('strictQuery', false);

mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => {
    console.log('Mongoose Connected');
})
.catch((e) => {
    console.error('Failed to connect to MongoDB:', e);
    process.exit(1); // Exit process if database connection fails
});
