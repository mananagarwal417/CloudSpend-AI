import os
import logging
# pyrefly: ignore [missing-import]
from langchain_google_genai import ChatGoogleGenerativeAI
# pyrefly: ignore [missing-import]
from langchain_community.document_loaders.csv_loader import CSVLoader
# pyrefly: ignore [missing-import]
from langchain_community.document_loaders import PyPDFLoader                

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def analyze_bill(file_path: str) -> str:
    api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")

    logger.info(f"analyze_bill called for: {file_path}")
    logger.info(f"API key present: {bool(api_key)}, key prefix: {api_key[:8] if api_key else 'N/A'}")

    if not api_key:
        return "ERROR: GEMINI_API_KEY environment variable is not set. Please add your Google AI Studio API key."

    try:
        # Load document based on file type
        logger.info(f"Loading document: {file_path}")
        if file_path.lower().endswith(".pdf"):
            loader = PyPDFLoader(file_path=file_path)
        else:
            loader = CSVLoader(file_path=file_path)

        data = loader.load()
        logger.info(f"Loaded {len(data)} pages/rows from document")

        # Combine all page/row content into a single text block
        full_text = "\n".join([doc.page_content for doc in data])

        if not full_text.strip():
            return "ERROR: The uploaded file appears to be empty or could not be parsed. Please ensure it contains billing data."

        # Truncate to avoid exceeding context limits (approx 30k chars)
        if len(full_text) > 30000:
            full_text = full_text[:30000] + "\n...[truncated]"

        logger.info(f"Sending {len(full_text)} chars to Gemini...")

        # Send directly to Gemini — no embeddings needed
        llm = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            google_api_key=api_key,
            temperature=0.3,
            request_timeout=60,  # 60-second timeout to prevent infinite hang
        )

        prompt = f"""You are an expert cloud cost optimization consultant.
Analyze the following cloud billing data carefully and provide detailed, actionable cost optimization recommendations.

Focus on:
1. Identifying idle or underutilized resources
2. Right-sizing opportunities (overprovisioned instances, databases, etc.)
3. Reserved Instance or Savings Plan opportunities
4. Storage optimization (unused volumes, old snapshots, expensive storage tiers)
5. Reducing data transfer costs
6. Architecture improvements (e.g., using serverless, spot instances)

For each recommendation, specify:
- The specific resource or service
- The estimated potential savings
- The action to take

Cloud Billing Data:
{full_text}

Provide your recommendations in a clear, structured format:"""

        response = llm.invoke(prompt)
        logger.info("Gemini response received successfully")
        return response.content

    except Exception as e:
        logger.error(f"Error in analyze_bill: {type(e).__name__}: {str(e)}")
        return f"ERROR: {type(e).__name__}: {str(e)}"
