# gemini_chat.py - FINAL WORKING VERSION
import os
from typing import List, Dict, Any
from dotenv import load_dotenv
import google.generativeai as genai

from rag_engine import build_context
from memory import get_history, add_message

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")
if not API_KEY:
    raise RuntimeError("GEMINI_API_KEY not set in .env")

genai.configure(api_key=API_KEY)
model = genai.GenerativeModel("gemini-2.5-flash")

def chat_with_rag(chat_id: str, user_prompt: str) -> str:
    """
    Main chat function that works with MongoDB.
    chat_id: The session/chat ID from frontend
    user_prompt: User's message
    Returns: AI response
    """
    print(f"🤖 AI Processing - Chat ID: {chat_id[:10]}...")
    
    # Use chat_id as session_id for memory.py compatibility
    session_id = chat_id
    
    # 1️⃣ Get RAG context from uploaded documents
    context = build_context(user_prompt, top_k=10)
    if not context.strip():
        context = "No relevant information was found in the uploaded documents."
        print("ℹ️  No document context found")

    # 2️⃣ Build instruction with context
    instruction_block = f"""
You are TempOGen - an AI document template generation assistant.

**CONTEXT FROM USER'S UPLOADED DOCUMENTS:**
{context}

**USER'S REQUEST:**
{user_prompt}

**INSTRUCTIONS:**
- Generate ONLY what the user asks for
- Use document context when relevant
- Format with **bold headings** for sections
- Be concise and professional
- Output in markdown format
""".strip()

    # 3️⃣ Get conversation history from memory
    messages: List[Dict[str, Any]] = []
    history = get_history(session_id)
    
    print(f"📜 History loaded: {len(history)} messages")
    
    for msg in history:
        messages.append({
            "role": msg["role"],
            "parts": [msg["content"]]
        })

    # 4️⃣ Add current user message
    messages.append({
        "role": "user",
        "parts": [instruction_block]
    })

    # 5️⃣ Generate response
    try:
        response = model.generate_content(messages)
        answer = response.text.strip()
        print(f"✅ AI Response generated ({len(answer)} chars)")
    except Exception as e:
        print(f"❌ AI Error: {e}")
        answer = "I apologize, but I encountered an error. Please try again."

    # 6️⃣ Save to memory (in-memory, not MongoDB)
    add_message(session_id, "user", user_prompt)
    add_message(session_id, "model", answer)

    return answer