from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime
from bson import ObjectId
import traceback

from db import chats_col, messages_col
from auth.deps import get_current_user
from gemini_chat import chat_with_rag

router = APIRouter(prefix="/chat", tags=["Chat"])

# -------------------- CREATE NEW CHAT --------------------

@router.post("/new")
def new_chat(user=Depends(get_current_user)):
    try:
        print(f"✅ Creating new chat for user: {user['_id']}")
        session_id = str(ObjectId())

        chat = {
            "user_id": str(user["_id"]),
            "session_id": session_id,
            "title": "New Document",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }

        res = chats_col.insert_one(chat)
        print(f"✅ Chat created, session: {session_id}")
        return {"chat_id": session_id, "message": "Chat created successfully"}

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# -------------------- CHAT HISTORY --------------------

@router.get("/history")
def chat_history(user=Depends(get_current_user)):
    try:
        chats = list(
            chats_col.find({"user_id": str(user["_id"])})
            .sort("created_at", -1)
            .limit(50)
        )

        result = []
        for c in chats:
            session_id = c.get("session_id")
            count = messages_col.count_documents({"session_id": session_id})

            result.append({
                "chat_id": session_id,
                "title": c.get("title", "Document"),
                "created_at": c["created_at"],
                "message_count": count
            })

        return result

    except Exception:
        traceback.print_exc()
        return []


# -------------------- GET MESSAGES --------------------

@router.get("/{chat_identifier}")
def get_messages(chat_identifier: str, user=Depends(get_current_user)):
    try:
        chat = chats_col.find_one({
            "session_id": chat_identifier,
            "user_id": str(user["_id"])
        })

        if not chat:
            raise HTTPException(status_code=404, detail="Chat not found")

        messages = list(
            messages_col.find({"session_id": chat_identifier})
            .sort("created_at", 1)
        )

        return [
            {
                "role": m["role"],
                "content": m["content"],
                "created_at": m["created_at"]
            }
            for m in messages
        ]

    except Exception:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail="Failed to get messages")


# -------------------- SEND MESSAGE --------------------

@router.post("/send")
def send_message(payload: dict, user=Depends(get_current_user)):
    try:
        session_id = payload.get("chat_id")
        message = payload.get("message")

        if not session_id or not message:
            raise HTTPException(status_code=400, detail="Missing data")

        chat = chats_col.find_one({
            "session_id": session_id,
            "user_id": str(user["_id"])
        })

        if not chat:
            raise HTTPException(status_code=404, detail="Chat not found")

        chat_id = ObjectId(chat["_id"])

        # Auto title
        count = messages_col.count_documents({
            "session_id": session_id,
            "role": "user"
        })

        if count == 0:
            title = " ".join(message.split()[:5])
            chats_col.update_one(
                {"_id": chat_id},
                {"$set": {"title": title}}
            )

        messages_col.insert_one({
            "chat_id": chat_id,
            "session_id": session_id,
            "user_id": str(user["_id"]),
            "role": "user",
            "content": message,
            "created_at": datetime.utcnow()
        })

        ai_response = chat_with_rag(str(chat_id), message)

        messages_col.insert_one({
            "chat_id": chat_id,
            "session_id": session_id,
            "user_id": str(user["_id"]),
            "role": "assistant",
            "content": ai_response,
            "created_at": datetime.utcnow()
        })

        return {"response": ai_response}

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
@router.get("/{chat_identifier}/document")
def get_document(chat_identifier: str, user=Depends(get_current_user)):
    chat = chats_col.find_one({
        "session_id": chat_identifier,
        "user_id": str(user["_id"])
    })

    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")

    return {
        "sections": chat.get("document_sections", [])
    }
@router.put("/{chat_identifier}/document")
def save_document(chat_identifier: str, payload: dict, user=Depends(get_current_user)):
    sections = payload.get("sections", [])
    mode = payload.get("mode", "append")  # append | replace

    chat = chats_col.find_one({
        "session_id": chat_identifier,
        "user_id": str(user["_id"])
    })

    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")

    if mode == "replace":
        new_sections = sections
    else:
        existing = chat.get("document_sections", [])
        new_sections = existing + sections

    chats_col.update_one(
        {"_id": chat["_id"]},
        {
            "$set": {
                "document_sections": new_sections,
                "updated_at": datetime.utcnow()
            }
        }
    )

    return {"success": True}
