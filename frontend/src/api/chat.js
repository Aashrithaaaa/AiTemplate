import api from "./api"; // Make sure this import exists

export const getChatHistory = async () => {
  try {
    console.log("📋 Fetching chat history...");
    const token = localStorage.getItem("token");
    
    if (!token) {
      console.warn("⚠️ No token, returning empty array");
      return [];
    }
    
    const res = await api.get("/chat/history"); // 'api' is now defined
    console.log("✅ Chat history received:", res.data.length, "chats");
    return res.data;
    
  } catch (error) {
    console.error("❌ Failed to get chat history:", error.message);
    
    // If 401, token is invalid
    if (error.response?.status === 401) {
      console.log("🔄 Token expired, clearing...");
      localStorage.removeItem("token");
    }
    
    return [];
  }
};

export const getChatMessages = async (chatId) => {
  try {
    console.log(`📨 Fetching messages for chat: ${chatId}`);
    const res = await api.get(`/chat/${chatId}`); // 'api' is now defined
    return res.data;
  } catch (error) {
    console.error(`❌ Failed to get messages for ${chatId}:`, error);
    return [];
  }
};

export const createNewChat = async () => {
  try {
    console.log("📝 Creating new chat...");
    const res = await api.post("/chat/new", {}); // 'api' is now defined
    console.log("✅ New chat created:", res.data.chat_id);
    return res.data.chat_id;
  } catch (error) {
    console.error("❌ Failed to create new chat:", error);
    const localId = `local_${Date.now()}`;
    console.log(`⚠️ Using local ID: ${localId}`);
    return localId;
  }
};