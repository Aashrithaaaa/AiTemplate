from pydantic import BaseModel

class CreateChatRequest(BaseModel):
    title: str

class SendMessageRequest(BaseModel):
    chat_id: str
    message: str
