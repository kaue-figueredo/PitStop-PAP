// Model de motos associadas ao cliente.
const mongoose = require("mongoose");

const MotoSchema = new mongoose.Schema({
    clienteId: { type: String, required: true },
    modelo: { type: String, required: true },
    matricula: { type: String, required: true },
    ano: { type: Number, required: true }
});

module.exports = mongoose.model("Moto", MotoSchema);
