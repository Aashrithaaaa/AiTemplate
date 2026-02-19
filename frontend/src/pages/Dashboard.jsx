import { useEffect, useState } from "react";
import api from "../api/api";
import Sidebar from "../chat/Sidebar";
import ChatWindow from "../chat/ChatWindow";

export default function Dashboard() {
  const [chatId, setChatId] = useState(null);

  return (
    <div style={{ display: "flex" }}>
      <Sidebar onSelect={setChatId} />
      <ChatWindow chatId={chatId} />
    </div>
  );
}
