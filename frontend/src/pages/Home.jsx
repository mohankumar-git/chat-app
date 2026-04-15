import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";

const Home = () => {
  const navigate = useNavigate();
  const userData = JSON.parse(localStorage.getItem("user"));

  const socketRef = useRef(null);
  if (!socketRef.current) {
    socketRef.current = io("http://localhost:5000");
  }
  const socket = socketRef.current;
  const selectedReceiverRef = useRef(null);

  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [selectedReceiver, setSelectedReceiver] = useState(null); // null = global
  console.log("selectedReceiver", selectedReceiver, !selectedReceiver);

  useEffect(() => {
    selectedReceiverRef.current = selectedReceiver;
  }, [selectedReceiver]);

  useEffect(() => {
    if (!userData) {
      navigate("/login");
      return;
    }

    socket.emit("join-global", userData);

    socket.on("users", (userList) => {
      setUsers(userList.filter((u) => u.userId !== userData._id));
    });

    socket.on("global-message", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on("messages", ({ messages: msgs, conversationId }) => {
      setMessages(msgs);
      setSelectedReceiver((prev) => ({ ...prev, conversationId }));
    });

    socket.on("receive-message", (msg) => {
      console.log("recieve-message", msg);
      if (
        selectedReceiverRef.current?.conversationId &&
        msg.conversationId?.toString() ===
          selectedReceiverRef.current.conversationId.toString()
      ) {
        setMessages((prev) => [...prev, msg]);
      }
    });

    socket.on("receive-global-message", (msg) => {
      if (!selectedReceiverRef.current) {
        console.log("recieve-global-message", msg);
        setMessages((prev) => [...prev, msg]);
      }
    });

    return () => {
      socket.off("users");
      socket.off("global-message");
      socket.off("messages");
      socket.off("receive-message");
      socket.off("receive-global-message");
    };
  }, []);

  const logout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    socket.disconnect();
    socketRef.current = null;
    navigate("/login");
  };

  const sendMessage = () => {
    try {
      console.log("message", message);

      if (!message.trim()) return;

      if (!selectedReceiver?.conversationId) {
        console.log("inside global");
        socket.emit("global-message", {
          text: message,
          sender: userData._id,
          username: userData.name,
        });

        return;
      }
      console.log("inside private");

      socket.emit("send-message", {
        conversationId: selectedReceiver.conversationId,
        text: message,
        sender: userData._id,
      });
    } catch (error) {
      console.log(error, "sendmessage");
    } finally {
      setMessage("");
    }
  };

  const handlePrivateChat = (receiver) => {
    if (selectedReceiver?.conversationId) {
      socket.emit("leave-private", {
        conversationId: selectedReceiver.conversationId,
      });
    }
    setMessages([]); // Clear previous messages when switching chats
    setSelectedReceiver(receiver);
    socket.emit("join-private", { sender: userData, receiver });
  };

  const switchGlobal = () => {
    if (selectedReceiver?.conversationId) {
      socket.emit("leave-private", {
        conversationId: selectedReceiver.conversationId,
      });
    }
    socket.emit("join-global", userData);
    setSelectedReceiver(null);
    setMessages([]);
  };

  const normalizeMessage = (msg) => {
    if (msg.username) {
      // Global / system message shape: { username, message }
      return { displayName: msg.username, text: msg.message || msg.text };
    }
    // Private message shape from DB: { sender, text }
    const isMe =
      msg.sender === userData._id || msg.sender?._id === userData._id;
    return {
      displayName: isMe ? userData.name : selectedReceiver?.username,
      text: msg.text,
      isPrivate: true,
    };
  };

  const isMine = (msg) => {
    if (msg.username) return msg.username === userData?.name;
    const senderId = msg.sender?._id || msg.sender;
    return senderId === userData._id;
  };

  return (
    <>
      {/* Sidebar */}
      <div
        className="chat-container"
        style={{ margin: "10px", height: "90vh" }}
      >
        <div className="chat-header joined">
          <div>Online users</div>
          {selectedReceiver && (
            <button onClick={switchGlobal}>Switch Global</button>
          )}
        </div>

        {users.map((user, i) => (
          <div
            className={`users ${selectedReceiver?.userId === user.userId ? "active" : ""}`}
            key={i}
            onClick={() => handlePrivateChat(user)}
          >
            <strong>{user.username}</strong>
          </div>
        ))}
      </div>

      {/* Chat panel */}
      <div className="chat-container">
        <div className="chat-header joined">
          <div>
            {selectedReceiver
              ? `Chat with ${selectedReceiver.username}`
              : `Welcome, ${userData?.name}! (Global)`}
          </div>
          <button onClick={logout}>Logout</button>
        </div>

        <div className="message-list">
          {messages.map((msg, index) => {
            const { displayName, text } = normalizeMessage(msg);
            console.log({ displayName, text });

            const mine = isMine(msg);

            return (
              <div key={index} className={`message ${mine ? "me " : ""}`}>
                {<strong>{displayName}: </strong>}
                {text}
              </div>
            );
          })}
        </div>

        <div className="chat-input">
          <input
            type="text"
            placeholder={
              selectedReceiver
                ? `Message ${selectedReceiver.username}...`
                : "Global chat"
            }
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <button onClick={sendMessage}>Send</button>
        </div>
      </div>
    </>
  );
};

export default Home;
