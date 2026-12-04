const app = require("./src/app");
const mongoose = require("mongoose");
require("dotenv").config();

const MONGO_URI = process.env.MONGO_URI;
mongoose.connect(MONGO_URI);

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
});
