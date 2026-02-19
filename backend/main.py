from fastapi import FastAPI, UploadFile, File, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from typing import List
from io import BytesIO
import os, textwrap
from datetime import datetime
from bson import ObjectId

from loaders.pdf_loader import extract_pdf_text
from loaders.docx_loader import extract_docx_text
from loaders.ppt_loader import extract_ppt_text
from loaders.excel_loader import extract_excel_text
from loaders.csv_loader import extract_csv_text
from loaders.audio_loader import extract_audio_text

from chunker import chunk_pages
from vector_store import clear_collection, store_chunks
from gemini_chat import chat_with_rag

from auth.routes import router as auth_router
from chat.routes import router as chat_router
from db import chats_col, messages_col

app = FastAPI()

app.include_router(auth_router)
app.include_router(chat_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# ---------------- FILE UPLOAD ----------------

# @app.post("/upload_files")
# async def upload_files(files: List[UploadFile] = File(...)):
#     chunks = []
#     paths = []

#     try:
#         for f in files:
#             path = os.path.join(UPLOAD_DIR, f.filename)
#             paths.append(path)
#             with open(path, "wb") as out:
#                 out.write(await f.read())

#             pages = extract_pdf_text(path)
#             chunks.extend(chunk_pages(pages))

#         clear_collection()
#         store_chunks(chunks)
#         return {"message": "Files uploaded"}

#     finally:
#         for p in paths:
#             if os.path.exists(p):
#                 os.remove(p)

@app.post("/upload_files")
async def upload_files(files: List[UploadFile] = File(...)):
    all_chunks = []
    paths = []

    try:
        for f in files:
            path = os.path.join(UPLOAD_DIR, f.filename)
            paths.append(path)

            with open(path, "wb") as out:
                out.write(await f.read())

            ext = path.lower()

            if ext.endswith(".pdf"):
                pages = extract_pdf_text(path)

            elif ext.endswith(".docx"):
                pages = extract_docx_text(path)

            elif ext.endswith((".ppt", ".pptx")):
                pages = extract_ppt_text(path)

            elif ext.endswith((".xls", ".xlsx")):
                pages = extract_excel_text(path)

            elif ext.endswith(".csv"):
                pages = extract_csv_text(path)

            elif ext.endswith((".mp3", ".wav", ".m4a")):
                pages = extract_audio_text(path)   # ✅ AUDIO WORKS

            elif ext.endswith((".png", ".jpg", ".jpeg")):
                # ✅ IMAGE PLACEHOLDER (same as your original project)
                pages = [{
                    "text": "Image uploaded. Describe or explain the image content.",
                    "page": 1
                }]

            else:
                raise ValueError("Unsupported file type")

            all_chunks.extend(chunk_pages(pages))

        clear_collection()
        store_chunks(all_chunks)

        return {"message": "Files uploaded", "chunks": len(all_chunks)}

    finally:
        for p in paths:
            if os.path.exists(p):
                os.remove(p)

# ---------------- OLD CHAT ENDPOINT ----------------

@app.post("/chat")
async def chat_endpoint(payload: dict = Body(...)):
    session_id = payload.get("session_id", str(datetime.utcnow().timestamp()))
    prompt = payload.get("prompt", "").strip()

    if not prompt:
        return JSONResponse(status_code=400, content={"error": "Empty prompt"})

    chat = chats_col.find_one({"session_id": session_id})
    if not chat:
        chat = {
            "session_id": session_id,
            "title": prompt[:30],
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        chat_id = chats_col.insert_one(chat).inserted_id
    else:
        chat_id = chat["_id"]

    messages_col.insert_one({
        "chat_id": chat_id,
        "session_id": session_id,
        "role": "user",
        "content": prompt,
        "created_at": datetime.utcnow()
    })

    ai_response = chat_with_rag(str(chat_id), prompt)

    messages_col.insert_one({
        "chat_id": chat_id,
        "session_id": session_id,
        "role": "assistant",
        "content": ai_response,
        "created_at": datetime.utcnow()
    })

    return {"response": ai_response}


# ---------------- EXPORT PDF ----------------

@app.post("/export_pdf")
async def export_pdf(payload: dict = Body(...)):
    sections = payload.get("sections", [])
    if not sections:
        return JSONResponse(status_code=400, content={"error": "No sections"})

    buffer = BytesIO()
    from reportlab.pdfgen import canvas
    from reportlab.lib.pagesizes import A4

    pdf = canvas.Canvas(buffer, pagesize=A4)
    w, h = A4
    y = h - 60

    for s in sections:
        pdf.setFont("Helvetica-Bold", 16)
        pdf.drawString(50, y, s.get("section", ""))
        y -= 24
        pdf.setFont("Helvetica", 12)

        for line in textwrap.wrap(s.get("content", ""), 90):
            if y < 80:
                pdf.showPage()
                y = h - 60
            pdf.drawString(50, y, line)
            y -= 16

    pdf.save()
    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "inline; filename=document.pdf"}
    )
