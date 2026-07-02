import os
from pymongo import MongoClient

DATABASE_URL = os.getenv("DATABASE_URL", "mongodb://localhost:27017/")

client = MongoClient(DATABASE_URL)
db = client.cloudspend_db
analyses_collection = db.bill_analyses

def get_db():
    return db
