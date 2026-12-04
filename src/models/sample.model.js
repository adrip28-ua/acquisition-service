const mongoose = require("mongoose");

const sampleSchema = new mongoose.Schema(
    {
        source: { type: String, default: "KUNNA" },
        deviceId: { type: String, required: true },
        magnitude: { type: String, required: true },
        metric: { type: String, required: true },

        timeStart: { type: Date, required: true },
        timeEnd: { type: Date, required: true },
        predictionDate: { type: Date, required: true },

        measurements: [
            {
                timestamp: Date,
                consumption: Number,
            },
        ],

        features: { type: [Number], required: true },
        featureCount: { type: Number, required: true },
    },
    {
        timestamps: true,
        collection: "prepared_samples",
    },
);

module.exports = mongoose.model("Sample", sampleSchema);
