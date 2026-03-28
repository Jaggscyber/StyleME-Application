from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import sqlite3
import bcrypt
import os
import csv
import json
from dotenv import load_dotenv
from openai import OpenAI
from database import init_db, get_db_connection

load_dotenv()
api_key = os.getenv("OPENAI_API_KEY")
client = OpenAI(api_key=api_key) if api_key else None

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 1. MOUNT STATIC FILES (Points to your inventory_store folder)
os.makedirs("inventory_store/images", exist_ok=True)
app.mount("/static", StaticFiles(directory="inventory_store"), name="static")

init_db()

# 2. READ CSV AND SAVE TO DATABASE (Updated to strip whitespaces)
def load_csv_to_db():
    if not os.path.exists("inventory.csv"):
        print("No inventory.csv found. Skipping ingestion.")
        return

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM inventory")
    if cursor.fetchone()[0] == 0:
        print("Populating database from inventory.csv...")
        with open("inventory.csv", "r", encoding="utf-8") as file:
            csv_reader = csv.DictReader(file)
            for row in csv_reader:
                # Strip spaces from all string values to prevent matching bugs
                clean_row = {k: v.strip() if isinstance(v, str) else v for k, v in row.items()}
                
                cursor.execute("""
                    INSERT INTO inventory (id, name, description, category, color, price, image_url, buy_link)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, (clean_row['id'], clean_row['name'], clean_row['description'], clean_row['category'], 
                      clean_row['color'], clean_row['price'], clean_row['image_url'], clean_row['buy_link']))
        conn.commit()
        print("Inventory populated successfully!")
    conn.close()

load_csv_to_db()

# --- Pydantic Models ---
class UserSignup(BaseModel): name: str; email: str; password: str
class UserLogin(BaseModel): email: str; password: str
class StyleRequest(BaseModel): prompt: str; user_id: int = 1 
class FeedbackRequest(BaseModel): user_id: int; type: str; comment: str

# --- Endpoints ---

@app.post("/api/signup")
def signup(user: UserSignup):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM users WHERE email = ?", (user.email,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password and decode to string for proper SQLite storage
    hashed_password = bcrypt.hashpw(user.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    cursor.execute("INSERT INTO users (name, email, password) VALUES (?, ?, ?)", 
                   (user.name, user.email, hashed_password))
    conn.commit()
    conn.close()
    
    return {"message": "User created successfully"}

@app.post("/api/login")
def login(user: UserLogin):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT id, name, password FROM users WHERE email = ?", (user.email,))
    db_user = cursor.fetchone()
    conn.close()
    
    # Check if user exists and password matches
    if not db_user or not bcrypt.checkpw(user.password.encode('utf-8'), db_user['password'].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    return {
        "message": "Login successful", 
        "token": f"mock_token_for_user_{db_user['id']}",
        "user_id": db_user['id'],
        "user_name": db_user['name']
    }

@app.post("/api/feedback")
def save_feedback(feedback: FeedbackRequest):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("INSERT INTO preferences (user_id, preference_type, comment) VALUES (?, ?, ?)", 
                   (feedback.user_id, feedback.type, feedback.comment))
    conn.commit()
    conn.close()
    return {"message": "Feedback saved"}

@app.get("/api/history/{user_id}")
def get_history(user_id: int):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, title FROM chat_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 10", (user_id,))
    sessions = [{"id": row['id'], "title": row['title']} for row in cursor.fetchall()]
    conn.close()
    return sessions

@app.post("/api/get-style")
async def get_style(request: StyleRequest):
    if not client: raise HTTPException(status_code=500, detail="OpenAI API key missing")

    conn = get_db_connection()
    cursor = conn.cursor()
    
    chat_title = request.prompt[:30] + "..." if len(request.prompt) > 30 else request.prompt
    cursor.execute("INSERT INTO chat_sessions (user_id, title) VALUES (?, ?)", (request.user_id, chat_title))
    conn.commit()

    # Upgraded System Prompt to handle singular/plural and synonyms better
    extraction_prompt = f"""
    Extract search keywords from this user request: "{request.prompt}"
    Return ONLY a JSON object with two keys:
    - "color": The requested color (e.g., "black", "red"). Leave empty string "" if none.
    - "keyword": The main item type (e.g., "pants", "shirt", "suit"). Map singulars to plurals (e.g., "pant" -> "pants"). Leave empty string "" if none.
    Example: {{"color": "black", "keyword": "pants"}}
    """
    
    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            response_format={ "type": "json_object" },
            messages=[{"role": "user", "content": extraction_prompt}]
        )
        
        try:
            search_params = json.loads(response.choices[0].message.content)
        except json.JSONDecodeError:
            search_params = {"color": "", "keyword": ""}
            
        # Get values safely, lowercase them, and strip spaces
        color_val = search_params.get('color', '').strip().lower()
        # Fallback to 'category' key just in case the LLM disobeys and uses the old key name
        keyword_val = search_params.get('keyword', search_params.get('category', '')).strip().lower()
        
        color_query = f"%{color_val}%"
        keyword_query = f"%{keyword_val}%"
        
        # Upgraded SQL Query: Now searches category, name, AND description to ensure a match!
        cursor.execute("""
            SELECT name, description, image_url, buy_link, price 
            FROM inventory 
            WHERE (LOWER(color) LIKE ? OR ? = '%%') 
            AND (LOWER(category) LIKE ? OR LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR ? = '%%')
            LIMIT 3
        """, (color_query, color_query, keyword_query, keyword_query, keyword_query, keyword_query))
        
        db_items = cursor.fetchall()
        conn.close()

        if not db_items:
            # Added dynamic fallback message
            return {
                "message": f"I couldn't find exact options for '{color_val} {keyword_val}' in stock right now. Could we try another color or style?",
                "outfits": []
            }

        # Format items for React
        outfits = []
        for item in db_items:
            outfits.append({
                "name": item['name'],
                "description": f"{item['description']} - ${item['price']}",
                "imageUrl": f"http://localhost:8000{item['image_url']}", 
                "buyLink": item['buy_link']
            })

        return {
            "message": "I found some great options in our inventory! Take a look at the style recommendations panel.",
            "outfits": outfits
        }

    except Exception as e:
        if 'conn' in locals(): conn.close()
        raise HTTPException(status_code=500, detail=str(e))