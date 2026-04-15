const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "chatroom",
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
  },
  text: String,
}, { timestamps: true });

module.exports = mongoose.model("message", messageSchema, "message");