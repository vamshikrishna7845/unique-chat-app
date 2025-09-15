import React, { useEffect, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { motion } from "framer-motion";

function App() {
  const [userId] = useState(uuidv4());
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    fetch("http://localhost:8000/online")
      .then(res => res.json())
      .then(setOnlineUsers);

    const ws = new WebSocket(`ws://localhost:8000/ws/${userId}`);
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "message") {
        setMessages(prev => [...prev, data.from_id + ": " + data.text]);
      }
      if (data.type === "typing") {
        setTyping(data.is_typing);
      }
    };
    setSocket(ws);
    return () => ws.close();
  }, [userId]);

  const sendMessage = (msg) => {
    if (socket && selectedUser) {
      socket.send(JSON.stringify({ type: "message", from_id: userId, to_id: selectedUser, text: msg }));
      setMessages(prev => [...prev, `Me: ${msg}`]);
    }
  };

  const sendTyping = (state) => {
    if (socket && selectedUser) {
      socket.send(JSON.stringify({ type: "typing", from_id: userId, to_id: selectedUser, is_typing: state }));
    }
  };

  return (
    <div className="flex">
      <div className="w-1/3 p-4 border-r">
        <h2 className="font-bold">Online Users</h2>
        <ul>
          {onlineUsers.map(u => (
            <motion.li whileHover={{ scale: 1.05 }} key={u} onClick={() => setSelectedUser(u)}>
              {u}
            </motion.li>
          ))}
        </ul>
      </div>
      <div className="flex-1 p-4">
        {selectedUser ? (
          <div>
            <h3 className="font-bold">Chat with {selectedUser}</h3>
            <div className="h-64 overflow-y-auto border p-2">
              {messages.map((m, i) => <div key={i}>{m}</div>)}
              {typing && <div className="italic text-sm">Typing...</div>}
            </div>
            <input className="border p-1 w-full mt-2" type="text"
              onKeyDown={(e) => {
                sendTyping(true);
                if (e.key === "Enter") {
                  sendMessage(e.target.value);
                  e.target.value = "";
                  sendTyping(false);
                }
              }}
              onBlur={() => sendTyping(false)}
            />
          </div>
        ) : (
          <div>Select a user to start chatting</div>
        )}
      </div>
    </div>
  );
}

export default App;
