const mongoose = require("mongoose");

async function connectDB() {
    try {
        await mongoose.connect("mongodb://127.0.0.1:27017/oficina");
        console.log("📌 MongoDB ligado com sucesso");
    } catch (error) {
        console.log("Erro ao ligar à base de dados", error);
        process.exit(1);
    }
}

module.exports = connectDB;
