import os
import certifi
from pymongo import MongoClient
from werkzeug.security import generate_password_hash
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), '.env'))

# 1. Database Connection (Using certifi to fix SSL handshake errors)
MONGODB_URI = os.getenv('MONGODB_URI') or os.getenv('MONGO_URI')
admin_email = os.getenv('SEED_ADMIN_EMAIL')
admin_password = os.getenv('SEED_ADMIN_PASSWORD')

if not MONGODB_URI or not admin_email or not admin_password:
    raise RuntimeError('MONGODB_URI, SEED_ADMIN_EMAIL, and SEED_ADMIN_PASSWORD must be configured.')

try:
    if "mongodb+srv" in MONGODB_URI:
        client = MongoClient(MONGODB_URI, tlsCAFile=certifi.where())
    else:
        client = MongoClient(MONGODB_URI)
        
    db = client['eco_tracker']

    # 2. Superadmin Credentials
    # 3. Check if admin already exists
    if db.users.find_one({"email": admin_email}):
        print("⚠️ Admin user already exists! Updating entry...")
        db.users.delete_one({"email": admin_email})

    # 4. Insert Admin Document
    admin_user = {
        "name": "Super Admin",
        "email": admin_email,
        "password": generate_password_hash(admin_password),
        "role": "admin"
    }

    db.users.insert_one(admin_user)
    print(f"✅ Superadmin account successfully created for: {admin_email}")

except Exception as e:
    print(f"❌ Connection error: {e}")
