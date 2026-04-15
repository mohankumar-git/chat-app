const express = require("express");
const cors = require("cors");
const http = require("http");
const socketIo = require("socket.io");
const userRoute = require("./routes/user.routes");
const connectDB = require("./config/dbConnect");
const Message = require("./models/message.model");
const ChatRoom = require("./models/chat.model");
// ✅ Bug 1 Fixed: Removed unused `getCppHeapStatistics` import

const app = express();
const server = http.createServer(app);

connectDB();

app.use(cors({ origin: "http://localhost:5173", methods: ["GET", "POST"] }));
app.use(express.json());
app.use("/api/user", userRoute);

const io = new socketIo.Server(server, {
  cors: { origin: "http://localhost:5173", methods: ["GET", "POST"] },
});

let users = [];

io.on("connection", (socket) => {
  console.log("user connects", socket.id);

  // 🔹 GLOBAL JOIN
  socket.on("join-global", (userData) => {
    // ✅ Bug 3 Fixed: Update socketId if user already exists (handles reconnects)
    const existingIndex = users.findIndex((u) => u.userId === userData._id);
    if (existingIndex !== -1) {
      users[existingIndex].socketId = socket.id;
    } else {
      users.push({
        socketId: socket.id,
        username: userData.name,
        userId: userData._id,
      });
    }

    io.emit("users", users);

  });

  // 🔹 PRIVATE JOIN
  socket.on("join-private", async ({ sender, receiver }) => {
    try {
      const senderId = sender._id;
      const receiverId = receiver.userId; // receiver comes from users[], which has userId

      let chat = await ChatRoom.findOne({
        isGroup: false,
        members: { $all: [senderId, receiverId] },
      });

      if (!chat) {
        chat = await ChatRoom.create({
          members: [senderId, receiverId],
        });
      }

      const messages = await Message.find({ conversationId: chat._id }).lean();

      socket.join(chat._id.toString());

      socket.emit("messages", {
        messages: messages || [],
        conversationId: chat._id.toString(),
      });
    } catch (err) {
      console.log(err);
    }
  });

  socket.on("leave-private", ({ conversationId }) => {
    if (conversationId) {
      socket.leave(conversationId);
      console.log(`Socket ${socket.id} left room ${conversationId}`);
    }
  });

  // 🔹 SEND MESSAGE
  socket.on("send-message", async ({ conversationId, text, sender }) => {
    try {
      const newMessage = await Message.create({ conversationId, sender, text });
      console.log("newMessage", newMessage);
      
      io.to(conversationId).emit("receive-message", newMessage);
    } catch (err) {
      console.log(err);
    }
  });

  socket.on("global-message", (newMessage) => {
    try {
      console.log("recieve-message", newMessage);

      io.emit("receive-global-message", newMessage);
    } catch (err) {
      console.log(err);
    }
  });

  // 🔹 DISCONNECT
  socket.on("disconnect", () => {
    const user = users.find((u) => u.socketId === socket.id);

    if (user) {
      users = users.filter((u) => u.socketId !== socket.id);

      io.emit("users", users);

    }
  });
});

server.listen(5000, () => console.log("Server running on port 5000"));