import shutil
import os
import datetime
from bson.objectid import ObjectId
from fastapi import APIRouter, UploadFile, File, BackgroundTasks
from database.models import get_db
from services.ai_service import analyze_bill

router = APIRouter()

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def process_bill_task(file_path: str, analysis_id: str):
    db = get_db()
    try:
        recommendations = analyze_bill(file_path)
        db.bill_analyses.update_one(
            {"_id": ObjectId(analysis_id)},
            {"$set": {"status": "completed", "recommendations": recommendations}}
        )
    except Exception as e:
        db.bill_analyses.update_one(
            {"_id": ObjectId(analysis_id)},
            {"$set": {"status": "failed", "recommendations": str(e)}}
        )

@router.post("/upload")
async def upload_bill(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    file_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    db = get_db()
    # Create DB entry
    db_analysis = {
        "filename": file.filename,
        "status": "processing",
        "recommendations": None,
        "created_at": datetime.datetime.utcnow()
    }
    result = db.bill_analyses.insert_one(db_analysis)
    analysis_id = str(result.inserted_id)
    
    # Process in background
    background_tasks.add_task(process_bill_task, file_path, analysis_id)
    
    return {"message": "File uploaded successfully", "analysis_id": analysis_id}

@router.get("/analysis/{analysis_id}")
def get_analysis(analysis_id: str):
    db = get_db()
    try:
        analysis = db.bill_analyses.find_one({"_id": ObjectId(analysis_id)})
        if not analysis:
            return {"error": "Analysis not found"}
        
        # Convert ObjectId to string for JSON serialization
        analysis["_id"] = str(analysis["_id"])
        return analysis
    except Exception:
        return {"error": "Invalid analysis ID"}
