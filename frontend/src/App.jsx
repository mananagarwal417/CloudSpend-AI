import { useState } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import UploadArea from './components/UploadArea';
import Recommendations from './components/Recommendations';
import './index.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function App() {
  const [analysisId, setAnalysisId] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);

  const handleFileUpload = async (file) => {
    setIsUploading(true);
    setError(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API_URL}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setAnalysisId(response.data.analysis_id);
    } catch (err) {
      console.error("Upload error", err);
      setError("Failed to upload bill. Make sure the backend is running.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="app-container">
      <motion.div 
        className="header"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1>CloudSpend-AI</h1>
        <p>AI-Powered Cloud Cost Optimization</p>
      </motion.div>

      <div className="content">
        <AnimatePresence mode="wait">
          {!analysisId ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="glass-card"
            >
              <h2>Upload Your Bill</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                Upload your AWS, GCP, or Azure billing CSV to get started.
              </p>
              <UploadArea onUpload={handleFileUpload} isUploading={isUploading} />
              {error && <p style={{ color: 'var(--error)', marginTop: '1rem' }}>{error}</p>}
            </motion.div>
          ) : (
            <motion.div
              key="recommendations"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card recommendations"
            >
              <Recommendations analysisId={analysisId} apiUrl={API_URL} onReset={() => setAnalysisId(null)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;
