const mongoose = require("mongoose");

const ClienteSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true },
    telefone: { type: String, required: true, unique: true },
    email: { type: String }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Cliente", ClienteSchema);
