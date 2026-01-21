const mongoose = require("mongoose");

const MarcacaoSchema = new mongoose.Schema(
  {
    cliente: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cliente",
      required: true
    },
    matricula: String,
    modelo: String,
    servico: { type: String, required: true },
    data: { type: String, required: true },
    hora: { type: String, required: true },
    observacoes: String,
    status: {
      type: String,
      enum: ["Pendente", "Confirmada", "Concluida"],
      default: "Pendente"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Marcacao", MarcacaoSchema);
