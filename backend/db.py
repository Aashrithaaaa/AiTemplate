# db.py - FINAL WITH COMPATIBILITY
from pymongo import MongoClient
import os
from dotenv import load_dotenv

# Load environment
load_dotenv()

# MongoDB configuration
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "tempogen")

print("=" * 50)
print("🚀 MONGODB CONNECTION")
print(f"   URI: {MONGO_URI}")
print(f"   Database: {DB_NAME}")

# Connect to MongoDB
try:
    client = MongoClient(
        MONGO_URI,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=5000
    )
    
    # Test connection
    client.admin.command('ping')
    print("✅ MongoDB connected successfully!")
    
    # Get database
    database = client[DB_NAME]
    
    # Initialize collections (NEW NAMES)
    users_collection = database["users"]
    password_reset_collection = database["password_reset"]
    chats_collection = database["chats"]
    messages_collection = database["messages"]
    
    # CREATE OLD NAMES FOR COMPATIBILITY
    chats_col = chats_collection
    messages_col = messages_collection
    users_col = users_collection
    password_reset_col = password_reset_collection
    
    print(f"✅ Collections initialized:")
    print(f"   - chats_col: {chats_col.name}")
    print(f"   - messages_col: {messages_col.name}")
    
    print("=" * 50)
    
except Exception as e:
    print(f"❌ MONGODB CONNECTION FAILED: {e}")
    print("⚠️  Running in memory-only mode")
    
    # Create dummy collections with BOTH names
    class DummyCollection:
        def find_one(self, *args, **kwargs): return None
        def insert_one(self, *args, **kwargs): 
            class Result: inserted_id = "dummy_id"
            return Result()
        def update_one(self, *args, **kwargs): pass
        def count_documents(self, *args, **kwargs): return 0
        def create_index(self, *args, **kwargs): pass
    
    chats_collection = DummyCollection()
    messages_collection = DummyCollection()
    users_collection = DummyCollection()
    password_reset_collection = DummyCollection()
    
    # Create old names too
    chats_col = chats_collection
    messages_col = messages_collection
    users_col = users_collection
    password_reset_col = password_reset_collection
    
    print("=" * 50)