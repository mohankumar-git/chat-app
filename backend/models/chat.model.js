const mongoose = require("mongoose");

const chatRoomSchema = new mongoose.Schema({
  isGroup: { type: Boolean, default: false },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: "user" }],
  groupName: String,
}, { timestamps: true });


module.exports = mongoose.model("chatroom", chatRoomSchema, "chatroom");