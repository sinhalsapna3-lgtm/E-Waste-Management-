const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
    deviceType: String,
    condition: String,
    price: Number,
    seller: String,
    status: {
        type: String,
        default: 'available'
    }
}, { timestamps: true });

module.exports = mongoose.model('Device', deviceSchema);